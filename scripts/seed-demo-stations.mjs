// Fills the radio app with fake stations for demos and UI work.
//
//   npm run seed          wipe previous demo stations, then insert fresh ones
//   npm run seed:clean    only wipe demo stations
//
// Needs the podcast app's seed data first (`npm run seed` in zeno-retro-podcasts):
// each demo station is built from one of its seed shows and their published episodes.
//
// Demo stations are marked is_demo and exist only in Supabase, never in Zeno:
// no stream, a simulated "now playing", and a database trigger keeps their
// tracks out of the zeno-worker's queue. Real stations are never touched.
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local')
  process.exit(1)
}
const db = createClient(url, key, { auth: { persistSession: false } })
const cleanOnly = process.argv.includes('--clean')

// Seed shows (by slug) that get a demo station. Vinyl Hour and The Cassette Club
// are left without one, so the studio still has podcasts to pick from.
const STATION_SHOWS = [
  'late-night-static',
  'disco-inferno-diaries',
  'analog-minds',
  'the-polaroid-files',
  'drive-in-double-feature',
  'groovy-gardens',
  'saturday-morning-rewind',
]

const DAY = 86400000

async function clean() {
  const { data, error } = await db.from('radio_stations').delete().eq('is_demo', true).select('id')
  if (error) throw error
  console.log(`Removed ${data?.length ?? 0} demo stations (and their playlists).`)
}

await clean()
if (cleanOnly) process.exit(0)

const { data: shows, error: showsErr } = await db
  .from('shows')
  .select('id, owner_id, slug, title, description, cover_url')
  .like('zeno_podcast_key', 'seed-%')
  .in('slug', STATION_SHOWS)
if (showsErr) throw showsErr
if (!shows?.length) {
  console.error('No seed podcasts found. Run `npm run seed` in zeno-retro-podcasts first.')
  process.exit(1)
}

const { data: taken } = await db.from('radio_stations').select('slug, show_id')
const takenSlugs = new Set((taken ?? []).map((r) => r.slug))
const takenShows = new Set((taken ?? []).map((r) => r.show_id).filter(Boolean))

let stationCount = 0
let trackCount = 0

for (const [i, slug] of STATION_SHOWS.entries()) {
  const show = shows.find((s) => s.slug === slug)
  if (!show) continue
  if (takenShows.has(show.id)) {
    console.log(`(${show.title} already has a real station: skipped)`)
    continue
  }
  let stationSlug = show.slug
  for (let n = 2; takenSlugs.has(stationSlug); n++) stationSlug = `${show.slug}-${n}`
  takenSlugs.add(stationSlug)

  const { data: station, error } = await db
    .from('radio_stations')
    .insert({
      owner_id: show.owner_id,
      source: 'show',
      show_id: show.id,
      title: show.title,
      description: show.description,
      cover_url: show.cover_url,
      slug: stationSlug,
      zeno_station_key: `demo-${stationSlug}`,
      stream_url: null,
      page_url: null,
      max_tracks: 50,
      is_demo: true,
      created_at: new Date(Date.now() - (20 + i * 3) * DAY).toISOString(),
    })
    .select('id')
    .single()
  if (error) throw new Error(`station ${slug}: ${error.message}`)
  stationCount++

  const { data: episodes, error: epErr } = await db
    .from('episodes')
    .select('id, title, audio_url, published_at')
    .eq('show_id', show.id)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
  if (epErr) throw epErr
  if (!episodes?.length) continue

  const { error: trErr } = await db.from('radio_tracks').insert(
    episodes.map((e) => ({
      station_id: station.id,
      episode_id: e.id,
      source_guid: e.id,
      title: e.title,
      audio_url: e.audio_url,
      status: 'on_air',
      zeno_track_ref: `demo-${e.id}`,
      created_at: e.published_at,
    })),
  )
  if (trErr) throw new Error(`tracks for ${slug}: ${trErr.message}`)
  trackCount += episodes.length
}

console.log(`Seeded ${stationCount} demo stations with ${trackCount} episodes on air.`)
