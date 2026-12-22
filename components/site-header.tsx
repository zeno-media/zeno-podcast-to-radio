import Link from 'next/link'
import clsx from 'clsx'
import { Logo } from '@/components/logo'
import { createClient } from '@/lib/supabase/server'

const NAV = [
  { href: '/#how', label: 'How it works' },
  { href: '/stations', label: 'Stations' },
  { href: '/#faq', label: 'FAQ' },
]

/**
 * Site header. `onSky` lays it over a sky hero (white text, glass buttons);
 * otherwise it sits on the page.
 */
export async function SiteHeader({ onSky = false }: { onSky?: boolean }) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  const user = data.user

  const link = clsx(
    'rounded-full px-3 py-2 text-[15px] font-semibold transition-colors',
    onSky ? 'text-white/80 hover:text-white' : 'text-muted hover:text-fg',
  )

  return (
    <header className={clsx('relative z-20', onSky ? 'absolute inset-x-0 top-0' : 'bg-bg')}>
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-5 py-5 sm:gap-4">
        <div className="flex items-center gap-6">
          <Logo onSky={onSky} />
          <nav className="hidden items-center md:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={link}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              <form action="/auth/signout" method="post">
                <button className={clsx(link, 'whitespace-nowrap max-sm:px-2')}>Sign out</button>
              </form>
              <Link href="/studio" className={onSky ? 'btn-glass' : 'btn-primary'}>
                Studio
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className={clsx(link, 'hidden sm:inline-flex')}>
                Sign in
              </Link>
              <Link href="/signup" className={onSky ? 'btn-glass' : 'btn-primary'}>
                Start a station
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
