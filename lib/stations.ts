import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchFeed, assertPublicHttpsUrl } from '@/lib/feed'
import { HttpError } from '@/lib/http'
import { slugify, stationName } from '@/lib/format'
import { kickRadioWorker } from '@/lib/worker'
import { zeno, ZenoError } from '@/lib/zeno'
import { PUBLIC_STATION_COLUMNS, type NowPlaying, type PublicStation, type Station, type Track } from '@/lib/types'

const GENRE_TALK = 31
const PREFERRED_COUNTRY = 'United States of America'
const LOGO_MAX_BYTES = 5 * 1024 * 1024
const LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export type StationSource = { source: 'show'; showId: string } | { source: 'rss'; rssUrl: string }

interface Candidate {
  guid: string
  title: string
  audioUrl: string
  episodeId?: string
}

interface Plan {
  title: string
  description: string
  coverUrl: string | null
  showId: string | null
  rssUrl: string | null
  candidates: Candidate[]
}

/** Works out what the station will play, from the user's show or a feed. */
async function planStation(db: SupabaseClient, userId: string, src: StationSource): Promise<Plan> {
  if (src.source === 'show') {
    const { data: show } = await db
      .from('shows')
      .select('id, owner_id, title, description, cover_url')
      .eq('id', src.showId)
      .maybeSingle<{ id: string; owner_id: string; title: string; description: string; cover_url: string | null }>()
    if (!show || show.owner_id !== userId) throw new HttpError(404, 'Podcast not found')
    const { data: existing } = await db.from('radio_stations').select('id').eq('show_id', show.id).maybeSingle()
    if (existing) throw new HttpError(409, 'This podcast already has a radio station')
    const { data: episodes } = await db
      .from('episodes')
      .select('id, title, audio_url')
      .eq('show_id', show.id)
      .eq('status', 'published')
      .not('audio_url', 'is', null)
      .order('published_at', { ascending: false })
    return {
      title: show.title,
      description: show.description,
      coverUrl: show.cover_url,
      showId: show.id,
      rssUrl: null,
      candidates: (episodes ?? []).map((e) => ({ guid: e.id, title: e.title, audioUrl: e.audio_url!, episodeId: e.id })),
    }
  }

  const url = assertPublicHttpsUrl(src.rssUrl).toString()
  const feed = await fetchFeed(url)
  return {
    title: feed.title,
    description: feed.description,
    coverUrl: feed.coverUrl ?? null,
    showId: null,
    rssUrl: url,
    candidates: feed.items.map((i) => ({ guid: i.guid, title: i.title, audioUrl: i.audioUrl })),
  }
}

/** Zeno wants the logo inline, 500 to 3000 px. If it is unusable the station is created without one. */
async function logoFor(coverUrl: string | null): Promise<{ logoBase64: string; logoMimeType: string } | undefined> {
  if (!coverUrl) return undefined
  try {
    assertPublicHttpsUrl(coverUrl)
    const res = await fetch(coverUrl, { signal: AbortSignal.timeout(8000) })
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    if (!res.ok || !LOGO_TYPES.includes(type)) return undefined
    const bytes = Buffer.from(await res.arrayBuffer())
    if (bytes.length > LOGO_MAX_BYTES) return undefined
    return { logoBase64: bytes.toString('base64'), logoMimeType: type }
  } catch {
    return undefined
  }
}

async function uniqueSlug(db: SupabaseClient, title: string): Promise<string> {
  const base = slugify(title)
  const { data } = await db.from('radio_stations').select('slug').like('slug', `${base}%`)
  const taken = new Set((data ?? []).map((r) => r.slug as string))
  if (!taken.has(base)) return base
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`
}

const MAX_NAME_TRIES = 20

/** Zeno's answer when a station with that name already exists in the project. */
function isNameTaken(err: unknown): boolean {
  return err instanceof ZenoError && /already has a radio station named/i.test(err.message)
}

/**
 * Creates the Zeno station as "Title Radio", or "Title Radio 2", "… 3" when the name is taken:
 * station names are unique across the whole Zeno project, which every user here shares.
 */
async function createUniquelyNamedStation(
  title: string,
  rest: Omit<Parameters<ReturnType<typeof zeno>['createStation']>[0], 'name'>,
): Promise<string> {
  const z = zeno()
  for (let n = 1; n <= MAX_NAME_TRIES; n++) {
    try {
      return await z.createStation({ ...rest, name: stationName(title, n) }, crypto.randomUUID())
    } catch (err) {
      if (!isNameTaken(err)) throw err
    }
  }
  throw new HttpError(409, 'Too many stations already use this podcast’s name. Try again later.')
}

/**
 * Creates the Zeno station (AutoDJ on shuffle), saves it, and queues its
 * first tracks for the zeno-worker to upload.
 */
export async function createStation(userId: string, src: StationSource): Promise<Station> {
  const db = createAdminClient()
  const plan = await planStation(db, userId, src)
  if (!plan.candidates.length) {
    throw new HttpError(
      400,
      src.source === 'show'
        ? 'This podcast has no published episodes with audio yet'
        : 'That feed has no episodes with audio',
    )
  }

  const z = zeno()
  const limit = await z.getStationLimit()
  if (limit.remaining !== null && limit.remaining <= 0) {
    throw new HttpError(
      409,
      `This Zeno project can have ${limit.maxStations ?? 'no more'} station${limit.maxStations === 1 ? '' : 's'}, and it's in use. Delete a station to free the slot.`,
    )
  }

  const countries = await z.listStationCountries().catch(() => [] as string[])
  const country = countries.includes(PREFERRED_COUNTRY) ? PREFERRED_COUNTRY : (countries[0] ?? PREFERRED_COUNTRY)
  const logo = await logoFor(plan.coverUrl)
  const stationKey = await createUniquelyNamedStation(plan.title, { genreId: GENRE_TALK, country, ...logo })

  try {
    await z.setAutoDjShuffle(stationKey, true)
    const [endpoint, maxTracks] = await Promise.all([
      z.getStreamEndpoint(stationKey),
      z.getAutoDjMaxTracks(stationKey).catch(() => null),
    ])

    const { data: station, error } = await db
      .from('radio_stations')
      .insert({
        owner_id: userId,
        source: src.source,
        show_id: plan.showId,
        rss_url: plan.rssUrl,
        title: plan.title,
        description: plan.description,
        cover_url: plan.coverUrl,
        slug: await uniqueSlug(db, plan.title),
        zeno_station_key: stationKey,
        stream_url: endpoint.streamUrl ?? null,
        page_url: endpoint.pageUrl ?? null,
        max_tracks: maxTracks,
        feed_synced_at: plan.rssUrl ? new Date().toISOString() : null,
      })
      .select()
      .single<Station>()
    if (error || !station) throw new HttpError(500, error?.message ?? 'Could not save the station')

    // Newest first, as many as the plan's AutoDJ holds.
    const seen = new Set<string>()
    const picks = plan.candidates.filter((c) => !seen.has(c.guid) && seen.add(c.guid)).slice(0, maxTracks || 50)
    const { error: trackErr } = await db.from('radio_tracks').insert(
      picks.map((c) => ({
        station_id: station.id,
        episode_id: c.episodeId ?? null,
        source_guid: c.guid,
        title: c.title,
        audio_url: c.audioUrl,
      })),
    )
    if (trackErr) {
      await db.from('radio_stations').delete().eq('id', station.id)
      throw new HttpError(500, trackErr.message)
    }

    await kickRadioWorker(station.id)
    return station
  } catch (e) {
    // Don't leave a Zeno station nobody can see (it would hold the project's only slot).
    await z.deleteStation(stationKey).catch((err) => console.error('cleanup: could not delete Zeno station', stationKey, err))
    throw e
  }
}

export async function deleteStation(station: Station) {
  // Demo stations never existed in Zeno.
  if (!station.is_demo) {
    try {
      await zeno().deleteStation(station.zeno_station_key)
    } catch (e) {
      if (!(e instanceof ZenoError && e.status === 404)) throw e
    }
  }
  const db = createAdminClient()
  const { error } = await db.from('radio_stations').delete().eq('id', station.id)
  if (error) throw new HttpError(500, error.message)
}

// ------------------------------------------------------------------ reads

export async function listPublicStations(): Promise<PublicStation[]> {
  const { data } = await createAdminClient()
    .from('radio_stations')
    .select(PUBLIC_STATION_COLUMNS)
    // Real stations first, so the one that actually streams leads.
    .order('is_demo', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(60)
    .returns<PublicStation[]>()
  return data ?? []
}

export async function getPublicStation(slug: string): Promise<PublicStation | null> {
  const { data } = await createAdminClient()
    .from('radio_stations')
    .select(PUBLIC_STATION_COLUMNS)
    .eq('slug', slug)
    .maybeSingle<PublicStation>()
  return data
}

/** Tracks listeners may see: only what is on the air. */
export async function getOnAirTitles(stationId: string): Promise<{ id: string; title: string }[]> {
  const { data } = await createAdminClient()
    .from('radio_tracks')
    .select('id, title')
    .eq('station_id', stationId)
    .eq('status', 'on_air')
    .order('created_at', { ascending: false })
  return data ?? []
}

export async function getTracks(db: SupabaseClient, stationId: string): Promise<Track[]> {
  const { data } = await db
    .from('radio_tracks')
    .select('*')
    .eq('station_id', stationId)
    .order('created_at', { ascending: false })
    .returns<Track[]>()
  return data ?? []
}

/** What the AutoDJ plays now, titled with our episode title when we know the track. */
export async function getNowPlaying(stationId: string): Promise<NowPlaying> {
  const db = createAdminClient()
  const { data: st } = await db
    .from('radio_stations')
    .select('zeno_station_key, is_demo')
    .eq('id', stationId)
    .maybeSingle<{ zeno_station_key: string; is_demo: boolean }>()
  if (!st) throw new HttpError(404, 'Station not found')
  if (st.is_demo) return demoNowPlaying(stationId)
  try {
    const cur = await zeno().getAutoDjCurrentTrack(st.zeno_station_key)
    const ref = cur.track?.reference ?? cur.reference
    let title = cur.track?.title ?? null
    if (ref) {
      const { data: t } = await db
        .from('radio_tracks')
        .select('title')
        .eq('station_id', stationId)
        .eq('zeno_track_ref', ref)
        .maybeSingle<{ title: string }>()
      if (t) title = t.title
    }
    return { onAir: Boolean(cur.onAir), title: cur.onAir ? title : null }
  } catch {
    return { onAir: false, title: null }
  }
}

const DEMO_SLOT_MS = 7 * 60 * 1000

/** Demo stations have no AutoDJ: pretend one, moving to another episode every 7 minutes. */
async function demoNowPlaying(stationId: string): Promise<NowPlaying> {
  const titles = await getOnAirTitles(stationId)
  if (!titles.length) return { onAir: false, title: null }
  let h = 0
  for (let i = 0; i < stationId.length; i++) h = (h * 31 + stationId.charCodeAt(i)) | 0
  const slot = Math.floor(Date.now() / DEMO_SLOT_MS)
  return { onAir: true, title: titles[Math.abs(h + slot * 7) % titles.length].title }
}
