import { HttpError } from '@/lib/errors'
import type { Station } from '@/lib/types'

/** Pure check, kept apart so it can be unit-tested. 404, not 403: don't reveal others' stations. */
export function assertStationOwner(station: Pick<Station, 'owner_id'> | null, userId: string): asserts station is Station {
  if (!station || station.owner_id !== userId) throw new HttpError(404, 'Station not found')
}
