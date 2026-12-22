import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { Sky } from '@/components/sky'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const sp = await searchParams
  const next = typeof sp.next === 'string' ? sp.next : '/studio'

  return (
    <Sky className="flex min-h-dvh flex-1 flex-col" id="login-sky">
      <div className="mx-auto w-full max-w-6xl px-5 py-5">
        <Logo onSky />
      </div>
      <main className="flex flex-1 items-center justify-center px-5 pb-24">
        <div className="w-full max-w-sm">
          <h1 className="headline text-sky-gradient pb-1 text-center text-5xl">Welcome back.</h1>
          <p className="mt-3 text-center text-white/85">Sign in to start or manage your station.</p>
          <div className="mt-8 rounded-[28px] bg-surface p-6 shadow-float sm:p-7">
            <p className="text-sm text-muted">Same account as Zeno Retro Podcasts.</p>
            <LoginForm next={next} />
          </div>
          <p className="mt-6 text-center text-sm text-white/85">
            New here?{' '}
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-white underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </Sky>
  )
}
