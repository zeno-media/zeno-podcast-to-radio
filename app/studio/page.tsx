import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { NewStation } from '@/components/new-station'
import { Cover, PageTitle } from '@/components/ui'
import { frequency } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import type { ShowOption, Station } from '@/lib/types'

export const metadata: Metadata = { title: 'Studio' }

export default async function StudioPage() {
  // Signed-in reads under RLS: only this user's stations and shows come back.
  const supabase = await createClient()
  const [{ data: stations }, { data: shows }] = await Promise.all([
    supabase.from('radio_stations').select('*').order('created_at', { ascending: false }).returns<Station[]>(),
    supabase
      .from('shows')
      .select('id, title, cover_url, episodes(count)')
      .eq('episodes.status', 'published')
      .order('created_at', { ascending: false })
      .returns<{ id: string; title: string; cover_url: string | null; episodes: { count: number }[] }[]>(),
  ])
  const byShow = new Map((stations ?? []).filter((s) => s.show_id).map((s) => [s.show_id!, s.id]))
  const options: ShowOption[] = (shows ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    cover_url: s.cover_url,
    published: s.episodes?.[0]?.count ?? 0,
    station_id: byShow.get(s.id) ?? null,
  }))

  return (
    <div className="space-y-14">
      <PageTitle kicker="Studio">Your stations</PageTitle>

      {stations && stations.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((s) => (
            <li key={s.id}>
              <Link
                href={`/studio/${s.id}`}
                className="card group flex items-center gap-4 p-3 pr-5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <Cover src={s.cover_url} alt={s.title} className="size-20 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-muted">
                    {frequency(s.slug)} FM · {s.source === 'show' ? 'Your podcast' : 'RSS feed'}
                  </p>
                  <p className="headline mt-1 line-clamp-2 text-lg text-fg">{s.title}</p>
                </div>
                <ArrowUpRight className="size-5 shrink-0 text-faint transition-colors group-hover:text-fg" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">No stations yet. Start one below.</p>
      )}

      <section>
        <h2 className="headline text-3xl text-fg">New station</h2>
        <p className="mt-2 mb-6 max-w-2xl text-muted">
          Choose one of your podcasts, or paste any podcast’s RSS feed. Its episodes go into a Zeno AutoDJ that plays them
          on shuffle, 24/7. New episodes join the rotation by themselves.
        </p>
        <NewStation shows={options} />
      </section>
    </div>
  )
}
