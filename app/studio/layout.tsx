import { redirect } from 'next/navigation'
import { SiteHeader } from '@/components/site-header'
import { createClient } from '@/lib/supabase/server'

export default async function StudioLayout({ children }: LayoutProps<'/studio'>) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/studio')

  return (
    <div className="flex flex-1 flex-col pb-24">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8">{children}</main>
    </div>
  )
}
