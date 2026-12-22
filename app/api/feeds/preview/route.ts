import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { fetchFeed } from '@/lib/feed'
import { handle } from '@/lib/http'

export const runtime = 'nodejs'

const body = z.object({ rssUrl: z.string().trim().min(1, 'Paste a feed URL').max(2000) })

/** Reads a podcast feed so the user can check it before making a station. */
export const POST = handle(async (req: Request) => {
  await requireUser()
  const { rssUrl } = body.parse(await req.json().catch(() => ({})))
  const feed = await fetchFeed(rssUrl)
  return NextResponse.json({
    title: feed.title,
    description: feed.description.slice(0, 280),
    coverUrl: feed.coverUrl ?? null,
    episodes: feed.items.length,
    latest: feed.items.slice(0, 3).map((i) => i.title),
  })
})
