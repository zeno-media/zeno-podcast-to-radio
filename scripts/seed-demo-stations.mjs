// Fills the app with fake stations for demos and UI work.
//
//   npm run seed          wipe previous demo data, then insert fresh data
//   npm run seed:clean    only wipe demo data
//
// Demo stations are marked is_demo and exist only in Supabase, never in Zeno:
// no stream, a simulated "now playing", and a database trigger keeps their
// tracks out of the radio-worker's queue. Real stations are never touched.
// They belong to seed-dj@example.com, which signs in with SEED_PASSWORD.
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local')
  process.exit(1)
}
const cleanOnly = process.argv.includes('--clean')
// There is no default password, so a public site never has a guessable login.
const SEED_PASSWORD = process.env.SEED_PASSWORD ?? ''
if (!cleanOnly && SEED_PASSWORD.length < 12) {
  console.error('Set SEED_PASSWORD in .env.local (12+ characters, e.g. from `openssl rand -hex 12`) before seeding.')
  process.exit(1)
}
const db = createClient(url, key, { auth: { persistSession: false } })

const DEMO_EMAIL = 'seed-dj@example.com'
const DAY = 86400000

const STATIONS = [
  {
    slug: 'late-night-static', title: 'Late Night Static',
    description: 'Call-in stories from the graveyard shift. Truckers, night nurses, radio DJs and insomniacs tell us what happens after midnight.',
    episodes: ['The Trucker Who Saw the Lights', 'Night Shift at Mercy General', 'Diner Confessions', 'The Last Caller', 'Static Between Stations'],
  },
  {
    slug: 'disco-inferno-diaries', title: 'Disco Inferno Diaries',
    description: 'Glitter, basslines and the dance floors that started it all. Oral histories from the clubs of the disco era.',
    episodes: ['Studio 54 Opening Night', 'The Bassline That Ate New York', 'Roller Disco Revival', 'Mirror Balls & Mixing Desks', 'Last Dance at the Paradise Garage'],
  },
  {
    slug: 'analog-minds', title: 'Analog Minds',
    description: 'Old tech, new ears. We take apart reel-to-reels, rotary phones and early home computers to see what made them tick.',
    episodes: ['Reel-to-Reel Restoration', 'The Rotary Phone Teardown', 'Inside the Walkman', 'Why Tubes Sound Warm'],
  },
  {
    slug: 'the-polaroid-files', title: 'The Polaroid Files',
    description: 'Every photo has a story. Listeners send in old Polaroids and we track down the people and places in the frame.',
    episodes: ['The Woman at the Fair', 'A Station Wagon in Ohio', 'Birthday, 1977', 'Two Strangers on a Pier'],
  },
  {
    slug: 'drive-in-double-feature', title: 'Drive-In Double Feature',
    description: 'Two B-movies, one car, zero shame. Reviews of creature features and cult classics from the drive-in era.',
    episodes: ['Attack of the 50 Foot Review', 'Beach Party Bingo', 'Midnight Movie Madness', 'Creature Double Bill'],
  },
  {
    slug: 'groovy-gardens', title: 'Groovy Gardens',
    description: 'Houseplants, macramé hangers and avocado-green kitchens. A cozy show about growing things the 70s way.',
    episodes: ['Spider Plants Forever', 'Macramé Hanger Basics', 'Terrariums in a Jar', 'Talking to Your Ferns'],
  },
  {
    slug: 'saturday-morning-rewind', title: 'Saturday Morning Rewind',
    description: 'Cereal, cartoons and pajamas. We rewatch the Saturday morning shows we grew up on and rank the theme songs.',
    episodes: ['Theme Song Power Rankings', 'The Cereal Box Prize Episode', 'Toy Commercials, Ranked', 'Crossover Specials'],
  },
]

async function findDemoUser() {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    const user = data.users.find((u) => u.email === DEMO_EMAIL)
    if (user || data.users.length < 200) return user
  }
}

const { data: removed, error: cleanErr } = await db.from('radio_stations').delete().eq('is_demo', true).select('id')
if (cleanErr) throw cleanErr
console.log(`Removed ${removed.length} demo stations (and their playlists).`)

let owner = await findDemoUser()
if (cleanOnly) {
  if (owner) {
    // Deleting the account would delete its stations, so keep it if someone made real ones with it.
    const { count, error } = await db.from('radio_stations').select('id', { count: 'exact', head: true }).eq('owner_id', owner.id)
    if (error) throw error
    if (count) console.log(`Kept ${DEMO_EMAIL}: it owns ${count} real station(s).`)
    else {
      const { error: delErr } = await db.auth.admin.deleteUser(owner.id)
      if (delErr) throw delErr
      console.log(`Removed ${DEMO_EMAIL}.`)
    }
  }
  process.exit(0)
}

if (owner) {
  const { error } = await db.auth.admin.updateUserById(owner.id, { password: SEED_PASSWORD })
  if (error) throw error
} else {
  const { data, error } = await db.auth.admin.createUser({ email: DEMO_EMAIL, password: SEED_PASSWORD, email_confirm: true })
  if (error) throw error
  owner = data.user
}

const { data: taken, error: takenErr } = await db.from('radio_stations').select('slug')
if (takenErr) throw takenErr
const takenSlugs = new Set(taken.map((r) => r.slug))

let trackCount = 0
for (const [i, s] of STATIONS.entries()) {
  let slug = s.slug
  for (let n = 2; takenSlugs.has(slug); n++) slug = `${s.slug}-${n}`
  takenSlugs.add(slug)

  const { data: station, error } = await db
    .from('radio_stations')
    .insert({
      owner_id: owner.id,
      rss_url: `https://example.com/${slug}.xml`,
      title: s.title,
      description: s.description,
      slug,
      zeno_station_key: `demo-${slug}`,
      max_tracks: 50,
      is_demo: true,
      created_at: new Date(Date.now() - (20 + i * 3) * DAY).toISOString(),
    })
    .select('id')
    .single()
  if (error) throw new Error(`station ${slug}: ${error.message}`)

  const { error: trErr } = await db.from('radio_tracks').insert(
    s.episodes.map((title, n) => ({
      station_id: station.id,
      source_guid: `${slug}-${n + 1}`,
      title,
      status: 'on_air',
      zeno_track_ref: `demo-${slug}-${n + 1}`,
      created_at: new Date(Date.now() - (s.episodes.length - n) * 7 * DAY).toISOString(),
    })),
  )
  if (trErr) throw new Error(`tracks for ${slug}: ${trErr.message}`)
  trackCount += s.episodes.length
}

console.log(`Seeded ${STATIONS.length} demo stations with ${trackCount} episodes on air.`)
