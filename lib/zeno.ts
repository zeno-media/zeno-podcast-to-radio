import 'server-only'
import { createZenoClient, type ZenoClient } from '@/lib/zeno-client'
import { serverEnv } from '@/lib/env'

export * from '@/lib/zeno-client'

let client: ZenoClient | undefined

/** Zeno REST client for the project in ZENO_API_KEY. Server only. */
export function zeno(): ZenoClient {
  client ??= createZenoClient({
    apiKey: serverEnv.zenoApiKey(),
    baseUrl: serverEnv.zenoApiUrl(),
    projectId: serverEnv.zenoProjectId(),
  })
  return client
}
