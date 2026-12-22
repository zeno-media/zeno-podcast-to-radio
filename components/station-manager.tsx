'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, Loader2, RotateCcw, Trash2 } from 'lucide-react'
import { api } from '@/lib/api-client'
import { frequency } from '@/lib/format'
import { CopyButton } from '@/components/copy-button'
import { LivePlayer } from '@/components/live-player'
import { Cover, TrackBadge } from '@/components/ui'
import { PENDING_TRACK_STATUSES, type Station, type Track } from '@/lib/types'

export function StationManager({ initialStation, initialTracks }: { initialStation: Station; initialTracks: Track[] }) {
  const router = useRouter()
  const [station, setStation] = useState(initialStation)
  const [tracks, setTracks] = useState(initialTracks)
  const [busy, setBusy] = useState<'retry' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const pending = tracks.some((t) => PENDING_TRACK_STATUSES.includes(t.status))
  const failed = tracks.filter((t) => t.status === 'failed' && !t.zeno_track_ref).length
  const onAir = tracks.filter((t) => t.status === 'on_air').length

  // While tracks are moving, follow them.
  useEffect(() => {
    if (!pending) return
    const timer = setInterval(async () => {
      try {
        const data = await api<{ station: Station; tracks: Track[] }>(`/api/stations/${station.id}`)
        setStation(data.station)
        setTracks(data.tracks)
      } catch {
        // Try again next tick.
      }
    }, 4000)
    return () => clearInterval(timer)
  }, [pending, station.id])

  async function retry() {
    setBusy('retry')
    setError(null)
    try {
      await api(`/api/stations/${station.id}/retry`, { method: 'POST' })
      setTracks((ts) => ts.map((t) => (t.status === 'failed' && !t.zeno_track_ref ? { ...t, status: 'queued', error: null } : t)))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    if (!confirm(`Take “${station.title}” off the air for good? This deletes the Zeno station and its playlist.`)) return
    setBusy('delete')
    setError(null)
    try {
      await api(`/api/stations/${station.id}`, { method: 'DELETE' })
      router.push('/studio')
      router.refresh()
    } catch (e) {
      setError((e as Error).message)
      setBusy(null)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <Cover src={station.cover_url} alt={station.title} className="size-32 shrink-0 shadow-float" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-muted">
            {frequency(station.slug)} FM · {station.source === 'show' ? 'From your podcast' : 'From an RSS feed'}
          </p>
          <h1 className="headline mt-2 text-4xl text-fg sm:text-5xl">{station.title}</h1>
          <p className="mt-3 text-sm text-muted">
            {onAir} on air
            {pending ? ' · more on the way' : ''}
            {station.max_tracks ? ` · playlist holds ${station.max_tracks} on this Zeno plan` : ''}
          </p>
        </div>
        <Link href={`/s/${station.slug}`} className="btn-secondary self-start sm:self-auto">
          Public page <ExternalLink className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        {(station.stream_url || station.is_demo) && (
          <LivePlayer
            stationId={station.id}
            streamUrl={station.stream_url}
            stationTitle={station.title}
            freq={frequency(station.slug)}
            demo={station.is_demo}
          />
        )}

        {station.is_demo && (
          <div className="card flex flex-col p-6">
            <h2 className="headline text-2xl text-fg">Demo station</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Fake data from <code className="font-mono text-xs">npm run seed</code>. It isn’t on Zeno, so there’s no stream:
              the playlist and “now playing” are simulated. Publishing or unpublishing episodes of this podcast still
              updates the playlist.
            </p>
          </div>
        )}

        {station.stream_url && (
          <div className="card flex flex-col p-6">
            <h2 className="headline text-2xl text-fg">Stream URL</h2>
            <p className="mt-1 text-sm text-muted">Share it, or paste it into any internet radio player.</p>
            <div className="mt-4 flex gap-2">
              <input readOnly value={station.stream_url} className="input font-mono text-xs" aria-label="Stream URL" />
              <CopyButton value={station.stream_url} />
            </div>
            <p className="mt-auto pt-5 text-sm text-muted">
              {station.source === 'show'
                ? 'Publishing an episode on Zeno Retro Podcasts adds it here; unpublishing takes it off.'
                : 'The feed is checked every 30 minutes; new episodes join the rotation.'}
            </p>
          </div>
        )}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6 pb-4">
          <h2 className="headline text-2xl text-fg">Playlist</h2>
          {failed > 0 && (
            <button type="button" className="btn-secondary" onClick={retry} disabled={busy !== null}>
              {busy === 'retry' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
              Retry {failed} failed
            </button>
          )}
        </div>
        {tracks.length === 0 ? (
          <p className="px-6 pb-6 text-muted">No episodes yet.</p>
        ) : (
          <ul className="divide-y divide-hairline border-t border-hairline">
            {tracks.map((t) => (
              <li key={t.id} className="flex flex-col gap-1.5 px-6 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                <span className="min-w-0 flex-1 truncate text-fg">{t.title}</span>
                {t.error && (
                  <span className="text-xs text-danger sm:max-w-xs sm:truncate" title={t.error}>
                    {t.error}
                  </span>
                )}
                <TrackBadge status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="headline text-xl text-fg">Sign off</h2>
          <p className="mt-1 text-sm text-muted">Deletes the Zeno station and its AutoDJ playlist, and frees the station slot.</p>
        </div>
        <button type="button" className="btn-danger shrink-0" onClick={remove} disabled={busy !== null}>
          {busy === 'delete' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
          Delete station
        </button>
      </section>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
