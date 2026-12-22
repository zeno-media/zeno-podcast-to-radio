import clsx from 'clsx'

// [cx, cy, r] puffs for each cloud bank, in a 1440 x 760 box.
const CLOUDS: { puffs: [number, number, number][]; opacity?: number }[] = [
  // Big bank, lower left.
  {
    puffs: [
      [60, 470, 90], [170, 420, 120], [300, 450, 105], [400, 490, 80], [230, 520, 95], [110, 540, 70], [-20, 500, 80],
    ],
  },
  // Bank, upper right.
  {
    puffs: [
      [1110, 250, 80], [1210, 200, 110], [1330, 230, 95], [1420, 270, 80], [1270, 290, 90], [1160, 300, 70],
    ],
  },
  // Wisps.
  { puffs: [[1020, 560, 55], [1090, 540, 70], [1160, 570, 55]], opacity: 0.75 },
  { puffs: [[470, 150, 40], [520, 135, 55], [580, 155, 40]], opacity: 0.6 },
]

// Deterministic stars (only shown in dark mode).
const STARS = Array.from({ length: 70 }, (_, i) => {
  const x = (i * 197.3) % 1440
  const y = (i * 83.7 + (i % 7) * 31) % 520
  const r = i % 9 === 0 ? 1.6 : i % 3 === 0 ? 1.1 : 0.7
  return { x, y, r, o: 0.35 + ((i * 13) % 10) / 16 }
})

/**
 * Open-sky backdrop for heroes: a blue gradient, soft clouds, and radio
 * waves rippling out from the middle. Turns into a starry night in dark mode.
 */
export function Sky({
  children,
  className,
  waves = true,
  id = 'sky',
}: {
  children: React.ReactNode
  className?: string
  waves?: boolean
  id?: string
}) {
  return (
    <section className={clsx('sky relative isolate overflow-hidden', className)}>
      <svg
        className="clouds-drift pointer-events-none absolute inset-0 -z-10 h-full w-full"
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <defs>
          <filter id={`${id}-cloud`} x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="80" xChannelSelector="R" yChannelSelector="G" result="puffy" />
            <feGaussianBlur in="puffy" stdDeviation="5" />
          </filter>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.65" stopColor="#f3f8ff" />
            <stop offset="1" stopColor="#c9dcf5" />
          </linearGradient>
        </defs>
        <g style={{ opacity: 'var(--star-opacity)' }}>
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
          ))}
        </g>
        <g filter={`url(#${id}-cloud)`} style={{ opacity: 'var(--cloud-opacity)' }}>
          {CLOUDS.map((c, i) => (
            <g key={i} opacity={c.opacity ?? 1}>
              {c.puffs.map(([cx, cy, r], j) => (
                <circle key={j} cx={cx} cy={cy} r={r} fill={`url(#${id}-fill)`} />
              ))}
            </g>
          ))}
        </g>
      </svg>
      {waves && (
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <span className="wave" />
          <span className="wave" style={{ animationDelay: '-3s' }} />
          <span className="wave" style={{ animationDelay: '-6s' }} />
        </div>
      )}
      {children}
    </section>
  )
}
