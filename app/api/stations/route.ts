import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { handle } from '@/lib/http'
import { createStation } from '@/lib/stations'

export const runtime = 'nodejs'
// Creating a station fetches the feed and cover and makes several Zeno calls.
export const maxDuration = 60

const body = z.object({ rssUrl: z.string().trim().min(1, 'Paste a feed URL').max(2000) })

export const POST = handle(async (req: Request) => {
  const user = await requireUser()
  const { rssUrl } = body.parse(await req.json().catch(() => ({})))
  const station = await createStation(user.id, rssUrl)
  return NextResponse.json({ station }, { status: 201 })
})
