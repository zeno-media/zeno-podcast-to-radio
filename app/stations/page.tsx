import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { StationCard } from '@/components/station-card'
import { EmptyState, PageTitle } from '@/components/ui'
import { listPublicStations } from '@/lib/stations'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Stations',
  description: 'Podcasts on the radio: tune in to a station and hear every episode on shuffle.',
}

export default async function StationsPage() {
  const stations = await listPublicStations()

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-10">
        <PageTitle kicker="The dial">All stations</PageTitle>
        <p className="mt-4 max-w-xl text-muted">Podcasts on the radio. Pick one and press play: episodes run on shuffle, 24/7.</p>
        <div className="mt-10">
          {stations.length === 0 ? (
            <EmptyState title="Nothing on the dial yet.">
              <p className="max-w-md text-muted">Be the first: turn a podcast into a station in about a minute.</p>
              <Link href="/signup" className="btn-primary mt-2">
                Start your station
              </Link>
            </EmptyState>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {stations.map((s) => (
                <li key={s.id}>
                  <StationCard station={s} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
