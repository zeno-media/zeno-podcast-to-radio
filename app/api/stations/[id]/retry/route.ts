import { NextResponse, type NextRequest } from 'next/server'
import { requireStationOwner } from '@/lib/auth'
import { handle, HttpError } from '@/lib/http'
import { kickRadioWorker } from '@/lib/worker'

export const runtime = 'nodejs'

/** Puts the station's failed tracks back in the queue. */
export const POST = handle(async (_req: NextRequest, ctx: RouteContext<'/api/stations/[id]'>) => {
  const { id } = await ctx.params
  const { station, db } = await requireStationOwner(id)
  if (station.is_demo) return NextResponse.json({ requeued: 0 })
  const { data, error } = await db
    .from('radio_tracks')
    .update({ status: 'queued', error: null, zeno_task_id: null })
    .eq('station_id', station.id)
    .eq('status', 'failed')
    .is('zeno_track_ref', null)
    .select('id')
  if (error) throw new HttpError(500, error.message)
  if (data?.length) await kickRadioWorker(station.id)
  return NextResponse.json({ requeued: data?.length ?? 0 })
})
