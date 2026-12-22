import Link from 'next/link'
import clsx from 'clsx'

/** Broadcast mark: a dot sending out two arcs each way. Uses currentColor. */
export function RadioMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden>
      <circle cx="16" cy="16" r="3.6" fill="currentColor" />
      <path d="M10.3 10.3a8 8 0 0 0 0 11.4M21.7 10.3a8 8 0 0 1 0 11.4" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M5.6 5.6a14.7 14.7 0 0 0 0 20.8M26.4 5.6a14.7 14.7 0 0 1 0 20.8"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  )
}

export function Logo({ href = '/', onSky = false }: { href?: string; onSky?: boolean }) {
  return (
    <Link
      href={href}
      className={clsx('flex shrink-0 items-center gap-1.5 rounded-full sm:gap-2', onSky ? 'text-white' : 'text-fg')}
      aria-label="Zeno Podcast to Radio home"
    >
      <RadioMark className={clsx('size-7', !onSky && 'text-accent')} />
      <span className="font-display text-[1.35rem] font-bold tracking-[-0.05em] whitespace-nowrap max-sm:text-[1.05rem]">
        <span className="max-sm:hidden">Zeno </span>Podcast<span className={onSky ? 'text-white/75' : 'text-muted'}> to </span>Radio
      </span>
    </Link>
  )
}
