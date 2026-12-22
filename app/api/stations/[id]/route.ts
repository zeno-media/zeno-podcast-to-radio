import { NextResponse, type NextRequest } from 'next/server'
import { requireStationOwner } from '@/lib/auth'
import { handle } from '@/lib/http'
import { deleteStation, getTracks } from '@/lib/stations'

export const runtime = 'nodejs'

/** The owner's view: the station and every track's state. */
export const GET = handle(async (_req: NextRequest, ctx: RouteContext<'/api/stations/[id]'>) => {
  const { id } = await ctx.params
  const { station, db } = await requireStationOwner(id)
  return NextResponse.json({ station, tracks: await getTracks(db, station.id) })
})

/** Deletes the Zeno station (freeing its slot) and everything about it here. */
export const DELETE = handle(async (_req: NextRequest, ctx: RouteContext<'/api/stations/[id]'>) => {
  const { id } = await ctx.params
  const { station } = await requireStationOwner(id)
  await deleteStation(station)
  return NextResponse.json({ deleted: true })
})
