import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { DemoChip, NowPlayingLine } from '@/components/live-player'
import { Cover } from '@/components/ui'
import { frequency } from '@/lib/format'
import type { PublicStation } from '@/lib/types'

export function StationCard({ station }: { station: PublicStation }) {
  return (
    <Link
      href={`/s/${station.slug}`}
      className="card group flex flex-col p-3 transition-transform duration-200 hover:-translate-y-1"
    >
      <Cover src={station.cover_url} alt={station.title} className="aspect-square w-full" />
      <div className="flex items-start justify-between gap-3 px-2 pt-4 pb-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-xs text-muted">
            {frequency(station.slug)} FM {station.is_demo && <DemoChip />}
          </p>
          <h3 className="headline mt-1 line-clamp-2 text-xl text-fg">{station.title}</h3>
          <NowPlayingLine stationId={station.id} className="mt-2" />
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-fg transition-colors group-hover:bg-btn group-hover:text-btn-fg">
          <ArrowUpRight className="size-4" aria-hidden />
        </span>
      </div>
    </Link>
  )
}
