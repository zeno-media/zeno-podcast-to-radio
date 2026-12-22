import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Logo } from '@/components/logo'
import { Sky } from '@/components/sky'
import { createClient } from '@/lib/supabase/server'
import { SignupForm } from './signup-form'

export const metadata: Metadata = { title: 'Create your account' }

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const sp = await searchParams
  const raw = typeof sp.next === 'string' ? sp.next : '/studio'
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/studio'

  // Already signed in: the "Start your station" buttons lead straight to the studio.
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (data.user) redirect(next)

  return (
    <Sky className="flex min-h-dvh flex-1 flex-col" id="signup-sky">
      <div className="mx-auto w-full max-w-6xl px-5 py-5">
        <Logo onSky />
      </div>
      <main className="flex flex-1 items-center justify-center px-5 pb-24">
        <div className="w-full max-w-sm">
          <h1 className="headline text-sky-gradient pb-1 text-center text-5xl">Start your station.</h1>
          <p className="mt-3 text-center text-white/85">Free account. Your podcast on the air in about a minute.</p>
          <div className="mt-8 rounded-[28px] bg-surface p-6 shadow-float sm:p-7">
            <p className="text-sm text-muted">One account for Zeno Podcast to Radio and Zeno Retro Podcasts.</p>
            <SignupForm next={next} />
          </div>
          <p className="mt-6 text-center text-sm text-white/85">
            Already have an account?{' '}
            <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-white underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </Sky>
  )
}
