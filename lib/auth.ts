import 'server-only'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { HttpError } from '@/lib/errors'
import { assertStationOwner } from '@/lib/auth-check'
import type { Station } from '@/lib/types'

export async function requireUser(): Promise<User> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) throw new HttpError(401, 'Sign in first')
  return data.user
}

export async function requireStationOwner(stationId: string) {
  const user = await requireUser()
  const db = createAdminClient()
  const { data } = await db.from('radio_stations').select('*').eq('id', stationId).maybeSingle<Station>()
  assertStationOwner(data, user.id)
  return { user, station: data, db }
}
