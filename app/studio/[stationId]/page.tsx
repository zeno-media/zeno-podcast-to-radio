import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { StationManager } from '@/components/station-manager'
import { createClient } from '@/lib/supabase/server'
import type { Station, Track } from '@/lib/types'

export const metadata: Metadata = { title: 'Station' }

export default async function StationStudioPage({ params }: PageProps<'/studio/[stationId]'>) {
  const { stationId } = await params
  // RLS: someone else's station simply isn't found.
  const supabase = await createClient()
  const { data: station } = await supabase.from('radio_stations').select('*').eq('id', stationId).maybeSingle<Station>()
  if (!station) notFound()
  const { data: tracks } = await supabase
    .from('radio_tracks')
    .select('*')
    .eq('station_id', station.id)
    .order('created_at', { ascending: false })
    .returns<Track[]>()

  return (
    <div className="space-y-8">
      <Link href="/studio" className="btn-ghost -ml-3 px-3 py-1.5">
        <ArrowLeft className="size-4" aria-hidden /> All stations
      </Link>
      <StationManager initialStation={station} initialTracks={tracks ?? []} />
    </div>
  )
}
