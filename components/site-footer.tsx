import Link from 'next/link'
import { Logo } from '@/components/logo'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/#how', label: 'How it works' },
      { href: '/#features', label: 'Features' },
      { href: '/#faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Listen',
    links: [
      { href: '/stations', label: 'All stations' },
      { href: '/signup', label: 'Start a station' },
      { href: '/login', label: 'Sign in' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-hairline">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Your podcast as a 24/7 radio station: every episode, on shuffle, around the clock. Streams hosted on Zeno.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="eyebrow text-fg">{col.title}</p>
            <ul className="mt-4 space-y-3 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-muted transition-colors hover:text-fg">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto w-full max-w-6xl px-5 pb-10 text-xs text-faint">
        © {new Date().getFullYear()} Zeno Podcast to Radio. A demo built on Zeno and Supabase.
      </div>
    </footer>
  )
}
