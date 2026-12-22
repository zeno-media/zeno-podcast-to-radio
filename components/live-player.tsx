'use client'
import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useNowPlaying } from '@/components/use-now-playing'
import { LivePill } from '@/components/ui'

type State = 'idle' | 'connecting' | 'playing' | 'error'

const BARS = [0.9, 0.55, 1.15, 0.7, 1, 0.6, 0.85, 1.2, 0.5, 0.95, 0.75, 1.05, 0.65, 0.9]

/**
 * The station's live stream: live pill (the station is broadcasting), level
 * meter (you are listening), now playing and volume.
 */
export function LivePlayer({
  stationId,
  streamUrl,
  stationTitle,
  freq,
  demo = false,
  className,
}: {
  stationId: string
  /** None for demo stations: they show listings only. */
  streamUrl: string | null
  stationTitle: string
  freq?: string
  demo?: boolean
  className?: string
}) {
  const audio = useRef<HTMLAudioElement>(null)
  const [state, setState] = useState<State>('idle')
  const [volume, setVolume] = useState(0.9)
  const [muted, setMuted] = useState(false)
  const now = useNowPlaying(stationId)
  const onAir = now?.onAir ?? false

  useEffect(() => {
    if (audio.current) audio.current.volume = muted ? 0 : volume
  }, [volume, muted])

  async function toggle() {
    const el = audio.current
    if (!el || !streamUrl) return
    if (state === 'playing' || state === 'connecting') {
      el.pause()
      // Drop the buffer: resuming a live stream should rejoin it live, not where it paused.
      el.removeAttribute('src')
      el.load()
      setState('idle')
      return
    }
    setState('connecting')
    el.src = streamUrl
    try {
      await el.play()
    } catch {
      setState('error')
    }
  }

  const listening = state === 'playing'

  return (
    <div className={clsx('card p-5 sm:p-6', className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <LivePill live={onAir} label={onAir ? 'On air' : now ? 'Off air' : 'Tuning…'} />
          {freq && <span className="font-mono text-xs text-muted">{freq} FM</span>}
          {demo && <DemoChip />}
        </div>
        <div className="flex h-6 items-end gap-[3px]" aria-hidden>
          {BARS.map((d, i) => (
            <span
              key={i}
              className={clsx('eq-bar h-full w-[3px] rounded-full', listening ? 'eq-live bg-accent' : 'bg-hairline')}
              style={listening ? { animationDuration: `${d}s`, animationDelay: `${i * -0.13}s` } : undefined}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-5">
        <button
          type="button"
          onClick={toggle}
          disabled={!streamUrl}
          title={streamUrl ? undefined : 'Demo station: no live audio'}
          className="btn-primary size-16 shrink-0 p-0 sm:size-[72px]"
          aria-label={listening || state === 'connecting' ? `Stop ${stationTitle}` : `Listen to ${stationTitle} live`}
        >
          {state === 'connecting' ? (
            <Loader2 className="size-7 animate-spin" aria-hidden />
          ) : listening ? (
            <Pause className="size-7" fill="currentColor" aria-hidden />
          ) : (
            <Play className="ml-1 size-7" fill="currentColor" aria-hidden />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted">Now playing</p>
          <p className="headline mt-1 truncate text-xl text-fg sm:text-2xl" aria-live="polite">
            {now?.title ?? (onAir ? 'On air' : now ? 'Warming up…' : '…')}
          </p>
          {state === 'error' ? (
            <p className="mt-1 text-sm text-danger">Couldn’t start the stream. The station may still be warming up; try again in a minute.</p>
          ) : !streamUrl ? (
            <p className="mt-1 text-sm text-muted">Demo station: listings only, no live audio.</p>
          ) : (
            <p className="mt-1 truncate text-sm text-muted">{listening ? stationTitle : state === 'connecting' ? 'Tuning in…' : 'Press play to tune in live.'}</p>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3 border-t border-hairline pt-4">
        <button
          type="button"
          className="rounded-full p-1 text-muted hover:text-fg"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={muted ? 0 : volume}
          onChange={(e) => {
            setVolume(Number(e.target.value))
            setMuted(false)
          }}
          aria-label="Volume"
          className="w-full max-w-56 accent-[var(--accent)]"
        />
        <span className="ml-auto hidden text-xs text-faint sm:inline">Shuffle · 24/7</span>
      </div>

      <audio
        ref={audio}
        preload="none"
        onPlaying={() => setState('playing')}
        onWaiting={() => setState((s) => (s === 'playing' ? 'connecting' : s))}
        onError={() => setState((s) => (s === 'idle' ? s : 'error'))}
      />
    </div>
  )
}

/** Marks a fake station from the seed data. */
export function DemoChip() {
  return (
    <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning" title="Demo data: this station is not on Zeno">
      Demo
    </span>
  )
}

/** One line for station cards: a live dot and what is playing. */
export function NowPlayingLine({ stationId, className }: { stationId: string; className?: string }) {
  const now = useNowPlaying(stationId, 30_000)
  return (
    <p className={clsx('flex min-w-0 items-center gap-2 text-sm text-muted', className)}>
      <span className={clsx(now?.onAir ? 'live-dot' : 'size-2 shrink-0 rounded-full bg-faint')} aria-hidden />
      <span className="truncate">{now ? (now.onAir ? (now.title ?? 'On air') : 'Off air') : 'Tuning…'}</span>
    </p>
  )
}
