/// <reference lib="deno.ns" />
// radio-worker: uploads podcast episodes to each station's Zeno AutoDJ, follows
// them until they are on the air, and checks the RSS feeds for new episodes.
//
// POST { action: 'sync' }             -> move every pending track along, refresh feeds that are due
// POST { action: 'sync', stationId }  -> same, and refresh that station's feed now
//
// Auth: the `x-worker-secret` header must equal WORKER_SECRET. Called by the
// Next.js server and by pg_cron (see migrations/..._worker.sql).
// Deploy with verify_jwt = false (see supabase/config.toml).

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { createZenoClient, uploadTaskOutcome, ZenoError, type ZenoClient } from '../_shared/zeno.ts'
import { fetchFeed } from '../_shared/feed.ts'

const STUCK_UPLOAD_MINUTES = 20

function env(name: string): string {
  const v = Deno.env.get(name)
  if (!v) throw new Error(`Missing env ${name}`)
  return v
}

type WorkerConfig = { workerSecret: string; zenoApiKey: string; zenoProjectId?: string; zenoApiUrl?: string }

let cachedConfig: { at: number; value: WorkerConfig } | undefined

/** Secrets come from Vault (public.get_worker_config); env vars override when set. */
async function loadConfig(db: SupabaseClient): Promise<WorkerConfig> {
  if (cachedConfig && Date.now() - cachedConfig.at < 60_000) return cachedConfig.value
  const { data, error } = await db.rpc('get_worker_config')
  if (error) throw new Error(`Could not load worker config: ${error.message}`)
  const vault = (data ?? {}) as Record<string, string>
  const value: WorkerConfig = {
    workerSecret: Deno.env.get('WORKER_SECRET') || vault.zeno_worker_secret || '',
    zenoApiKey: Deno.env.get('ZENO_API_KEY') || vault.zeno_api_key || '',
    zenoProjectId: Deno.env.get('ZENO_PROJECT_ID') || vault.zeno_project_id || undefined,
    zenoApiUrl: Deno.env.get('ZENO_API_URL') || vault.zeno_api_url || undefined,
  }
  cachedConfig = { at: Date.now(), value }
  return value
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function errorText(e: unknown) {
  if (e instanceof ZenoError) return `Zeno: ${e.message}${e.hint ? ` (${e.hint})` : ''}`
  return e instanceof Error ? e.message : String(e)
}

// Rows in radio_tracks move: queued -> uploading -> processing -> on_air (or failed).

const AUTODJ_MAX_BYTES = 50 * 1024 * 1024
const UPLOADS_PER_RUN = 3
const FEED_REFRESH_MINUTES = 30

type TrackRow = {
  id: string
  station_id: string
  title: string
  audio_url: string | null
  status: string
  zeno_task_id: string | null
  zeno_track_ref: string | null
  updated_at: string
  radio_stations: { zeno_station_key: string; max_tracks: number | null; title: string } | null
}

const TRACK_SELECT =
  'id, station_id, title, audio_url, status, zeno_task_id, zeno_track_ref, updated_at, radio_stations!inner(zeno_station_key, max_tracks, title)'

async function setTrack(db: SupabaseClient, id: string, patch: Record<string, unknown>) {
  const { error } = await db.from('radio_tracks').update(patch).eq('id', id)
  if (error) console.error('track update failed', id, error.message)
}

function trackFileName(title: string, contentType: string) {
  const ext = /mp4|m4a|aac/.test(contentType) ? 'm4a' : /wav/.test(contentType) ? 'wav' : /ogg/.test(contentType) ? 'ogg' : 'mp3'
  const base = title.replace(/[\\/:*?"<>|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Episode'
  return `${base}.${ext}`
}

/** Sends one queued track's audio to the station's AutoDJ. */
async function uploadTrack(db: SupabaseClient, zeno: ZenoClient, t: TrackRow) {
  const station = t.radio_stations!
  // Claim it, so overlapping runs never upload twice.
  const { data: claimed } = await db
    .from('radio_tracks')
    .update({ status: 'uploading', error: null })
    .eq('id', t.id)
    .eq('status', 'queued')
    .select('id')
  if (!claimed?.length) return

  try {
    if (station.max_tracks) {
      const { count } = await db
        .from('radio_tracks')
        .select('id', { count: 'exact', head: true })
        .eq('station_id', t.station_id)
        .in('status', ['uploading', 'processing', 'on_air'])
        .neq('id', t.id)
      if ((count ?? 0) >= station.max_tracks) {
        await setTrack(db, t.id, { status: 'failed', error: `The station's playlist is full (${station.max_tracks} tracks on this Zeno plan)` })
        return
      }
    }
    if (!t.audio_url) throw new Error('This episode has no audio yet')
    const src = await fetch(t.audio_url, { redirect: 'follow' })
    if (!src.ok || !src.body) throw new Error(`Could not read the episode audio (${src.status})`)
    const size = Number(src.headers.get('content-length')) || undefined
    if (size && size > AUTODJ_MAX_BYTES) {
      await src.body.cancel()
      await setTrack(db, t.id, {
        status: 'failed',
        error: `The episode is ${Math.round(size / 1048576)} MB; Zeno's AutoDJ takes files up to 50 MB`,
      })
      return
    }
    const rawType = (src.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    const contentType = rawType.startsWith('audio/') ? rawType : 'audio/mpeg'
    const task = await zeno.uploadAutoDjTrackStream(station.zeno_station_key, {
      stream: src.body,
      fileName: trackFileName(t.title, contentType),
      contentType,
      size,
    })
    await setTrack(db, t.id, { status: 'processing', zeno_task_id: task.task_id, error: null })
  } catch (e) {
    console.error('track upload failed', t.id, e)
    await setTrack(db, t.id, { status: 'failed', error: errorText(e) })
  }
}

/** Returns true when the track went on air in this call. */
async function pollTrack(db: SupabaseClient, zeno: ZenoClient, t: TrackRow): Promise<boolean> {
  if (!t.zeno_task_id) {
    await setTrack(db, t.id, { status: 'failed', error: 'Lost track of the Zeno upload. Retry it.' })
    return false
  }
  try {
    const task = await zeno.getAutoDjUploadTask(t.zeno_task_id)
    const outcome = uploadTaskOutcome(task)
    if (outcome === 'done') {
      const ref = task.data?.reference ?? null
      if (ref) {
        // Players show this while it plays (Zeno's default is the file name).
        await zeno
          .updateAutoDjTrack(t.radio_stations!.zeno_station_key, ref, { title: t.title.slice(0, 200), artist: t.radio_stations!.title.slice(0, 200) })
          .catch((e) => console.warn('track metadata update failed', t.id, e))
      }
      await setTrack(db, t.id, { status: 'on_air', zeno_track_ref: ref, error: null })
      return true
    } else if (outcome === 'failed') {
      await setTrack(db, t.id, {
        status: 'failed',
        error: `Zeno could not process the audio${task.error || task.message ? `: ${task.error || task.message}` : ''}`,
      })
    }
  } catch (e) {
    console.error('track poll failed', t.id, e)
    if (e instanceof ZenoError && e.status === 404) await setTrack(db, t.id, { status: 'failed', error: errorText(e) })
  }
  return false
}

/** A new station's AutoDJ only starts once restarted: do that when it has tracks but plays nothing. */
async function ensurePlaying(zeno: ZenoClient, stationKey: string) {
  try {
    const now = await zeno.getAutoDjCurrentTrack(stationKey)
    if (!now.onAir) await zeno.restartAutoDj(stationKey)
  } catch (e) {
    console.warn('could not start AutoDJ', stationKey, e)
  }
}

/** Adds the feeds' new episodes, up to each playlist's room. */
async function refreshFeeds(db: SupabaseClient, stationId?: string) {
  const due = new Date(Date.now() - FEED_REFRESH_MINUTES * 60000).toISOString()
  let q = db.from('radio_stations').select('id, rss_url, max_tracks').eq('is_demo', false)
  q = stationId ? q.eq('id', stationId) : q.or(`feed_synced_at.is.null,feed_synced_at.lt.${due}`)
  const { data: stations, error } = await q.limit(5)
  if (error) throw error
  for (const st of stations ?? []) {
    try {
      const feed = await fetchFeed(st.rss_url)
      const { data: existing } = await db.from('radio_tracks').select('source_guid, status').eq('station_id', st.id)
      const known = new Set((existing ?? []).map((r) => r.source_guid))
      const active = (existing ?? []).filter((r) => r.status !== 'failed').length
      const room = st.max_tracks ? Math.max(0, st.max_tracks - active) : 50
      const fresh = feed.items.filter((i) => !known.has(i.guid)).slice(0, room)
      if (fresh.length) {
        const { error: insErr } = await db.from('radio_tracks').upsert(
          fresh.map((i) => ({ station_id: st.id, source_guid: i.guid, title: i.title, audio_url: i.audioUrl })),
          { onConflict: 'station_id,source_guid', ignoreDuplicates: true },
        )
        if (insErr) console.error('feed insert failed', st.id, insErr.message)
      }
    } catch (e) {
      console.error('feed refresh failed', st.id, e)
    }
    await db.from('radio_stations').update({ feed_synced_at: new Date().toISOString() }).eq('id', st.id)
  }
}

async function sync(db: SupabaseClient, zeno: ZenoClient, stationId?: string) {
  if (stationId) await refreshFeeds(db, stationId)
  await refreshFeeds(db)

  const { data, error } = await db
    .from('radio_tracks')
    .select(TRACK_SELECT)
    .in('status', ['queued', 'uploading', 'processing'])
    .order('created_at', { ascending: true })
    .limit(100)
    .returns<TrackRow[]>()
  if (error) throw error
  const tracks = (data ?? []).filter((t) => t.radio_stations)

  const started = new Set<string>()
  for (const t of tracks.filter((t) => t.status === 'processing')) {
    if (await pollTrack(db, zeno, t)) started.add(t.radio_stations!.zeno_station_key)
  }
  for (const key of started) await ensurePlaying(zeno, key)
  for (const t of tracks.filter((t) => t.status === 'uploading')) {
    const ageMin = (Date.now() - new Date(t.updated_at).getTime()) / 60000
    if (ageMin > STUCK_UPLOAD_MINUTES) await setTrack(db, t.id, { status: 'failed', error: 'Sending the audio to Zeno timed out' })
  }
  // Uploads run in parallel, a few per run; the rest wait for the next run.
  await Promise.all(tracks.filter((t) => t.status === 'queued').slice(0, UPLOADS_PER_RUN).map((t) => uploadTrack(db, zeno, t)))
  return tracks.length
}

function inBackground(work: Promise<unknown>): boolean {
  const rt = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime
  if (!rt?.waitUntil) return false
  rt.waitUntil(work.catch((e) => console.error('background work failed', e)))
  return true
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const config = await loadConfig(db)

  const secret = req.headers.get('x-worker-secret') ?? ''
  if (!config.workerSecret || !timingSafeEqual(secret, config.workerSecret)) return json({ error: 'unauthorized' }, 401)

  let body: { action?: string; stationId?: string }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'invalid json' }, 400)
  }

  if (!config.zenoApiKey) return json({ error: 'Zeno API key not configured (npm run sync:secrets)' }, 503)
  const zeno = createZenoClient({
    apiKey: config.zenoApiKey,
    baseUrl: config.zenoApiUrl,
    projectId: config.zenoProjectId,
  })

  if (body.action === 'sync') {
    // Uploads can take a while: let them finish after answering.
    const work = sync(db, zeno, body.stationId)
    if (inBackground(work)) return json({ accepted: true }, 202)
    return json({ checked: await work })
  }

  return json({ error: 'unknown action' }, 400)
})
