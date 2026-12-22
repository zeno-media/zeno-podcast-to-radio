import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { handle } from '@/lib/http'
import { createStation } from '@/lib/stations'

export const runtime = 'nodejs'
// Creating a station fetches the feed and cover and makes several Zeno calls.
export const maxDuration = 60

const body = z.discriminatedUnion('source', [
  z.object({ source: z.literal('show'), showId: z.uuid('Pick one of your podcasts') }),
  z.object({ source: z.literal('rss'), rssUrl: z.string().trim().min(1, 'Paste a feed URL').max(2000) }),
])

export const POST = handle(async (req: Request) => {
  const user = await requireUser()
  const src = body.parse(await req.json().catch(() => ({})))
  const station = await createStation(user.id, src)
  return NextResponse.json({ station }, { status: 201 })
})
