import clsx from 'clsx'

/** A clean FM scale (88 to 108 MHz) with a needle at the station's frequency. Decoration. */
export function Dial({ freq, className }: { freq: string; className?: string }) {
  const f = Math.min(108, Math.max(88, Number(freq)))
  const pos = (n: number) => 16 + ((n - 88) / 20) * 368
  const x = pos(f)
  const marks = Array.from({ length: 41 }, (_, i) => i)
  return (
    <svg viewBox="0 0 400 56" className={clsx('text-faint', className)} role="img" aria-label={`Tuned to ${freq} FM`}>
      {marks.map((i) => {
        const mx = 16 + i * 9.2
        const major = i % 5 === 0
        return (
          <line
            key={i}
            x1={mx}
            x2={mx}
            y1={major ? 8 : 14}
            y2="26"
            stroke="currentColor"
            strokeWidth={major ? 1.5 : 1}
            strokeLinecap="round"
            opacity={major ? 0.9 : 0.5}
          />
        )
      })}
      {[88, 92, 96, 100, 104, 108].map((n) => (
        <text key={n} x={pos(n)} y="44" textAnchor="middle" fontSize="10" fontFamily="var(--font-code)" fill="currentColor">
          {n}
        </text>
      ))}
      <line x1={x} x2={x} y1="2" y2="32" stroke="var(--live)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx={x} cy="2.5" r="2.5" fill="var(--live)" />
    </svg>
  )
}
