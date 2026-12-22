import 'server-only'
import { serverEnv } from '@/lib/env'

/**
 * Asks the zeno-worker Edge Function (deployed from zeno-retro-podcasts) to move
 * radio tracks along now, instead of waiting for the every-minute cron.
 * Best effort: the cron picks up anything this misses.
 */
export async function kickRadioWorker(stationId?: string) {
  try {
    const res = await fetch(serverEnv.workerUrl(), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-worker-secret': serverEnv.workerSecret() },
      body: JSON.stringify({ action: 'radio-sync', stationId }),
      cache: 'no-store',
    })
    if (!res.ok) console.warn('zeno-worker radio-sync answered', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.warn('zeno-worker radio-sync failed', e)
  }
}
