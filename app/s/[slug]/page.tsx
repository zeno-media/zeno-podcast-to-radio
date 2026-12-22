import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Sky } from '@/components/sky'
import { LivePlayer } from '@/components/live-player'
import { CopyButton } from '@/components/copy-button'
import { Dial } from '@/components/dial'
import { Cover } from '@/components/ui'
import { frequency } from '@/lib/format'
import { getOnAirTitles, getPublicStation } from '@/lib/stations'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/s/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const station = await getPublicStation(slug)
  if (!station) return { title: 'Station not found' }
  return {
    title: station.title,
    description: `${station.title}, on air 24/7: every episode, on shuffle.`,
    openGraph: { title: `${station.title} · Live`, images: station.cover_url ? [station.cover_url] : undefined },
  }
}

export default async function StationPage({ params }: PageProps<'/s/[slug]'>) {
  const { slug } = await params
  const station = await getPublicStation(slug)
  if (!station) notFound()
  const tracks = await getOnAirTitles(station.id)
  const freq = frequency(station.slug)

  return (
    <div className="flex flex-1 flex-col">
      <Sky className="pb-16" id="station-sky">
        <SiteHeader onSky />
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-5 pt-32 text-center">
          <Cover src={station.cover_url} alt={station.title} className="size-36 shadow-float sm:size-44" />
          <p className="mt-7 font-mono text-sm text-white/80">{freq} FM · Shuffle · 24/7</p>
          <h1 className="headline text-sky-gradient mt-2 pb-2 text-5xl sm:text-7xl">{station.title}</h1>
          {station.description && <p className="mt-3 line-clamp-3 max-w-2xl text-white/85">{station.description}</p>}

          <div className="mt-12 w-full text-left">
            {station.stream_url || station.is_demo ? (
              <LivePlayer
                stationId={station.id}
                streamUrl={station.stream_url}
                stationTitle={station.title}
                freq={freq}
                demo={station.is_demo}
                className="shadow-float"
              />
            ) : (
              <p className="card p-6 text-muted">This station has no stream yet.</p>
            )}
          </div>
        </div>
      </Sky>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-5">
        <Dial freq={freq} className="mx-auto block w-full max-w-md" />

        {station.stream_url && (
          <section className="card p-6 sm:p-7">
            <h2 className="headline text-2xl text-fg">Listen anywhere</h2>
            <p className="mt-1 text-sm text-muted">Paste this into VLC, Apple Music or any app that plays internet radio.</p>
            <div className="mt-4 flex gap-2">
              <input readOnly value={station.stream_url} className="input font-mono text-xs" aria-label="Stream URL" />
              <CopyButton value={station.stream_url} />
            </div>
            {station.page_url && (
              <a
                href={station.page_url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
              >
                Open on Zeno.FM <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </section>
        )}

        <section className="card overflow-hidden">
          <div className="flex items-end justify-between gap-4 px-6 pt-6 pb-4 sm:px-7">
            <h2 className="headline text-2xl text-fg">In the rotation</h2>
            <span className="text-sm text-muted">
              {tracks.length} episode{tracks.length === 1 ? '' : 's'}
            </span>
          </div>
          {tracks.length === 0 ? (
            <p className="px-6 pb-6 text-muted sm:px-7">Episodes are on their way to the station. Check back in a minute.</p>
          ) : (
            <ol className="divide-y divide-hairline border-t border-hairline">
              {tracks.map((t, i) => (
                <li key={t.id} className="flex items-center gap-5 px-6 py-3.5 sm:px-7">
                  <span className="w-6 shrink-0 font-mono text-xs text-faint">{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 truncate text-fg">{t.title}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
