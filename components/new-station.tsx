'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Radio } from 'lucide-react'
import { api } from '@/lib/api-client'
import { Cover } from '@/components/ui'
import type { Station } from '@/lib/types'

type Preview = { title: string; description: string; coverUrl: string | null; episodes: number; latest: string[] }

export function NewStation() {
  const router = useRouter()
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
      const { station } = await api<{ station: Station }>('/api/stations', { method: 'POST', json: { rssUrl } })
      router.push(`/studio/${station.id}`)
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
      setBusy(null)
    }
  }

  const canCreate = Boolean(preview && preview.episodes > 0)

  return (
    <div className="card p-6 sm:p-8">
      <form onSubmit={checkFeed} className="max-w-2xl">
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
