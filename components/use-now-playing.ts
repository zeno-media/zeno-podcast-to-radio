'use client'
import { useEffect, useState } from 'react'
import type { NowPlaying } from '@/lib/types'

/** Polls the station's now-playing endpoint while the tab is visible. */
export function useNowPlaying(stationId: string, everyMs = 15_000): NowPlaying | null {
  const [now, setNow] = useState<NowPlaying | null>(null)

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined

    async function tick() {
      if (document.visibilityState === 'visible') {
        try {
          const res = await fetch(`/api/stations/${stationId}/now-playing`, { cache: 'no-store' })
          if (res.ok && !stopped) setNow((await res.json()) as NowPlaying)
        } catch {
          // Network blip: keep the last answer, try again next tick.
        }
      }
      if (!stopped) timer = setTimeout(tick, everyMs)
    }
    tick()
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(timer)
        tick()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [stationId, everyMs])

  return now
}
