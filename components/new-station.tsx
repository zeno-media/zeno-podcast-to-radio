'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import clsx from 'clsx'
import { Loader2, Radio } from 'lucide-react'
import { api } from '@/lib/api-client'
import { Cover } from '@/components/ui'
import type { ShowOption, Station } from '@/lib/types'

type Tab = 'show' | 'rss'
type Preview = { title: string; description: string; coverUrl: string | null; episodes: number; latest: string[] }

export function NewStation({ shows }: { shows: ShowOption[] }) {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>(shows.length ? 'show' : 'rss')
  const [showId, setShowId] = useState<string | null>(null)
  const [rssUrl, setRssUrl] = useState('')
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState<'preview' | 'create' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function checkFeed(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPreview(null)
    setBusy('preview')
    try {
      setPreview(await api<Preview>('/api/feeds/preview', { method: 'POST', json: { rssUrl } }))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function create() {
    setError(null)
    setBusy('create')
    try {
      const body = tab === 'show' ? { source: 'show', showId } : { source: 'rss', rssUrl }
      const { station } = await api<{ station: Station }>('/api/stations', { method: 'POST', json: body })
      router.push(`/studio/${station.id}`)
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
      setBusy(null)
    }
  }

  const canCreate = tab === 'show' ? Boolean(showId) : Boolean(preview && preview.episodes > 0)

  return (
    <div className="card p-6 sm:p-8">
      <div role="tablist" aria-label="Station source" className="segmented">
        {(
          [
            ['show', 'Pick a podcast'],
            ['rss', 'Paste a feed URL'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => {
              setTab(value)
              setError(null)
            }}
            className="segment"
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'show' ? (
        <div className="mt-6">
          {shows.length === 0 ? (
            <p className="text-sm text-muted">
              You have no podcasts on Zeno Retro Podcasts yet. Paste a feed URL instead, or create a show there first.
            </p>
          ) : (
            <fieldset>
              <legend className="label">Your podcasts</legend>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shows.map((s) => {
                  const disabled = Boolean(s.station_id) || s.published === 0
                  return (
                    <li key={s.id}>
                      <label
                        className={clsx(
                          'flex cursor-pointer items-center gap-3 rounded-2xl p-2.5 pr-4 ring-1 transition-colors',
                          showId === s.id ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface ring-hairline hover:bg-surface-2',
                          disabled && 'cursor-not-allowed opacity-50 hover:bg-surface',
                        )}
                      >
                        <input
                          type="radio"
                          name="show"
                          className="sr-only"
                          value={s.id}
                          disabled={disabled}
                          checked={showId === s.id}
                          onChange={() => setShowId(s.id)}
                        />
                        <Cover src={s.cover_url} alt={s.title} className="size-14 shrink-0 rounded-xl" />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-fg">{s.title}</span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {s.station_id
                              ? 'Already a station'
                              : s.published === 0
                                ? 'No published episodes'
                                : `${s.published} published episode${s.published === 1 ? '' : 's'}`}
                          </span>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          )}
        </div>
      ) : (
        <form onSubmit={checkFeed} className="mt-6 max-w-2xl">
          <label htmlFor="rss" className="label">
            Podcast RSS feed
          </label>
          <div className="flex gap-2">
            <input
              id="rss"
              type="url"
              required
              inputMode="url"
              placeholder="https://feeds.example.com/my-show.xml"
              className="input"
              value={rssUrl}
              onChange={(e) => {
                setRssUrl(e.target.value)
                setPreview(null)
              }}
            />
            <button className="btn-secondary shrink-0" disabled={busy !== null || !rssUrl}>
              {busy === 'preview' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Check feed
            </button>
          </div>
          <p className="hint">Any public podcast feed works. Episodes over 50 MB are skipped (Zeno’s AutoDJ limit).</p>
          {preview && (
            <div className="mt-4 flex gap-4 rounded-2xl bg-surface-2 p-3">
              <Cover src={preview.coverUrl} alt={preview.title} className="size-20 shrink-0" />
              <div className="min-w-0">
                <p className="headline pt-1 text-xl text-fg">{preview.title}</p>
                <p className="mt-1 text-sm font-semibold text-accent">
                  {preview.episodes} episode{preview.episodes === 1 ? '' : 's'} with audio
                </p>
                {preview.latest.length > 0 && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted">Latest: {preview.latest.join(' · ')}</p>
                )}
              </div>
            </div>
          )}
        </form>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-hairline pt-6">
        <button type="button" className="btn-primary btn-lg" disabled={!canCreate || busy !== null} onClick={create}>
          {busy === 'create' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Radio className="size-4" aria-hidden />}
          {busy === 'create' ? 'Building your station…' : 'Put it on the air'}
        </button>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
