import 'server-only'
import { serverEnv } from '@/lib/env'

/**
 * Asks the radio-worker Edge Function (supabase/functions/radio-worker) to move
 * radio tracks along now, instead of waiting for the every-minute cron.
 * Best effort: the cron picks up anything this misses.
 */
export async function kickRadioWorker(stationId?: string) {
  try {
    const res = await fetch(serverEnv.workerUrl(), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-worker-secret': serverEnv.workerSecret() },
      body: JSON.stringify({ action: 'sync', stationId }),
      cache: 'no-store',
    })
    if (!res.ok) console.warn('radio-worker sync answered', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.warn('radio-worker sync failed', e)
  }
}
