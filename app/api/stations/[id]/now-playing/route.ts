import { NextResponse, type NextRequest } from 'next/server'
import { handle } from '@/lib/http'
import { getNowPlaying } from '@/lib/stations'

export const runtime = 'nodejs'

/** Public: is the station on air, and what is it playing. Nothing else. */
export const GET = handle(async (_req: NextRequest, ctx: RouteContext<'/api/stations/[id]'>) => {
  const { id } = await ctx.params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Station not found' }, { status: 404 })
  const now = await getNowPlaying(id)
  return NextResponse.json(now, { headers: { 'cache-control': 'public, max-age=5, s-maxage=10' } })
})
