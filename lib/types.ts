export type TrackStatus = 'queued' | 'uploading' | 'processing' | 'on_air' | 'removing' | 'failed'

export interface Station {
  id: string
  owner_id: string
  source: 'show' | 'rss'
  show_id: string | null
  rss_url: string | null
  title: string
  description: string
  cover_url: string | null
  slug: string
  zeno_station_key: string
  stream_url: string | null
  page_url: string | null
  max_tracks: number | null
  feed_synced_at: string | null
  /** Fake station from `npm run seed`: exists only here, never in Zeno. */
  is_demo: boolean
  created_at: string
  updated_at: string
}

/** What anyone may see about a station. */
export type PublicStation = Pick<Station, 'id' | 'title' | 'description' | 'cover_url' | 'slug' | 'stream_url' | 'page_url' | 'created_at' | 'is_demo'>
export const PUBLIC_STATION_COLUMNS = 'id, title, description, cover_url, slug, stream_url, page_url, created_at, is_demo'

export interface Track {
  id: string
  station_id: string
  episode_id: string | null
  source_guid: string
  title: string
  audio_url: string | null
  status: TrackStatus
  zeno_task_id: string | null
  zeno_track_ref: string | null
  error: string | null
  created_at: string
  updated_at: string
}

export const PENDING_TRACK_STATUSES: TrackStatus[] = ['queued', 'uploading', 'processing', 'removing']

/** The podcast app's shows, as the studio picker needs them. */
export interface ShowOption {
  id: string
  title: string
  cover_url: string | null
  published: number
  station_id: string | null
}

export interface NowPlaying {
  onAir: boolean
  title: string | null
}
