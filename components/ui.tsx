import clsx from 'clsx'
import type { TrackStatus } from '@/lib/types'

const TRACK_STYLE: Record<TrackStatus, { label: string; className: string }> = {
  queued: { label: 'Queued', className: 'bg-surface-2 text-muted' },
  uploading: { label: 'Sending to Zeno', className: 'bg-accent-soft text-accent' },
  processing: { label: 'Processing', className: 'bg-accent-soft text-accent' },
  on_air: { label: 'On air', className: 'bg-success-soft text-success' },
  removing: { label: 'Coming off air', className: 'bg-warning-soft text-warning' },
  failed: { label: 'Failed', className: 'bg-danger-soft text-danger' },
}

export function TrackBadge({ status }: { status: TrackStatus }) {
  const s = TRACK_STYLE[status]
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        s.className,
      )}
    >
      {status === 'on_air' && <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden />}
      {s.label}
    </span>
  )
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
      <h3 className="headline text-3xl text-fg">{title}</h3>
      {children}
    </div>
  )
}

// Sky-ish gradients for stations without cover art.
const GRADIENTS = [
  ['#1c47c9', '#6fb6f5'],
  ['#0f766e', '#5eead4'],
  ['#6d28d9', '#a5b4fc'],
  ['#c2410c', '#fdba74'],
  ['#be185d', '#f9a8d4'],
]

function hashString(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

function initials(title: string) {
  const words = title.replace(/^the\s+/i, '').split(/\s+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)).toUpperCase()
}

function PlaceholderCover({ title, className }: { title: string; className?: string }) {
  const h = hashString(title)
  const [a, b] = GRADIENTS[h % GRADIENTS.length]
  return (
    <div
      role="img"
      aria-label={title}
      className={clsx('@container grid place-items-center overflow-hidden rounded-2xl', className)}
      style={{ backgroundImage: `linear-gradient(150deg, ${a}, ${b})` }}
    >
      <span className="font-display text-[34cqw] leading-none font-semibold tracking-[-0.06em] text-white/95">
        {initials(title)}
      </span>
    </div>
  )
}

export function Cover({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  if (!src) return <PlaceholderCover title={alt} className={className} />
  // Covers come from Zeno's CDN or a podcast's own feed host: plain <img> avoids next/image domain config.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={clsx('rounded-2xl object-cover ring-1 ring-black/5', className)} />
}

export function PageTitle({ kicker, children, actions }: { kicker?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {kicker && <p className="eyebrow text-accent">{kicker}</p>}
        <h1 className="headline mt-2 text-4xl text-fg sm:text-5xl">{children}</h1>
      </div>
      {actions}
    </div>
  )
}

/** Small live/off-air pill. */
export function LivePill({ live, label }: { live: boolean; label?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold',
        live ? 'bg-danger-soft text-live' : 'bg-surface-2 text-muted',
      )}
    >
      <span className={clsx(live ? 'live-dot' : 'size-2 rounded-full bg-faint')} aria-hidden />
      {label ?? (live ? 'Live' : 'Off air')}
    </span>
  )
}
