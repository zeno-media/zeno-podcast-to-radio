import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Infinity as InfinityIcon, Play, Plug, Radio, Rss, Sparkles } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Sky } from '@/components/sky'
import { RadioMark } from '@/components/logo'
import { Dial } from '@/components/dial'
import { NowPlayingLine } from '@/components/live-player'
import { StationCard } from '@/components/station-card'
import { Cover } from '@/components/ui'
import { frequency } from '@/lib/format'
import { listPublicStations } from '@/lib/stations'
import type { PublicStation } from '@/lib/types'

export const dynamic = 'force-dynamic'

const STEPS = [
  'Sign in and pick one of your shows on Zeno Retro Podcasts, or paste the RSS feed of any podcast you have the rights to.',
  'We create a Zeno radio station for it and send every episode to its AutoDJ, newest first.',
  'The AutoDJ plays them on shuffle, around the clock. You get a public station page and a stream URL.',
  'Publish a new episode and it joins the rotation by itself. Unpublish one and it comes off the air.',
]

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Your back catalog, working again',
    text: 'Episode 3 from two years ago deserves listeners too. On shuffle, every episode gets its turn.',
  },
  {
    icon: InfinityIcon,
    title: 'Set it and forget it',
    text: 'New episodes join the station as you publish them. Feeds are checked every half hour.',
  },
  {
    icon: Radio,
    title: 'Plays everywhere',
    text: 'One stream URL works in any browser, VLC, Apple Music and most internet radio apps.',
  },
  {
    icon: Rss,
    title: 'Any podcast, any host',
    text: 'Start from your show here, or from any public RSS feed. No re-uploading, no editing.',
  },
]

const FAQ = [
  {
    q: 'What does it cost?',
    a: 'Nothing, for this demo. It runs on a free Zeno sandbox project, with room for a limited number of stations and up to 50 episodes in each playlist.',
  },
  {
    q: 'Which podcasts can I use?',
    a: 'Any of your shows on Zeno Retro Podcasts, or any public podcast RSS feed served over https. Only put podcasts on the air that you have the right to rebroadcast.',
  },
  {
    q: 'How does the shuffle work?',
    a: 'Episodes go into the station’s Zeno AutoDJ, newest first, up to the playlist limit. Shuffle is on, so the order changes as it plays, around the clock.',
  },
  {
    q: 'What happens when I publish a new episode?',
    a: 'For a show on Zeno Retro Podcasts it joins the station within a minute or two, and unpublishing takes it off. For an RSS feed, new episodes are picked up every 30 minutes.',
  },
  {
    q: 'Where can people listen?',
    a: 'On the station’s page here, on its Zeno.FM page, or in any player that takes a stream URL.',
  },
  {
    q: 'Are there limits on episodes?',
    a: 'Episodes larger than 50 MB are skipped, which is the AutoDJ’s upload limit. Everything else is played as is.',
  },
]

export default async function Home() {
  const stations = await listPublicStations()
  const featured = stations.find((s) => s.stream_url) ?? null

  return (
    <div className="flex flex-1 flex-col">
      <Sky className="pb-24">
        <SiteHeader onSky />
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-5 pt-36 text-center sm:pt-40">
          <div className="flex items-center gap-3 text-white/60" aria-hidden>
            <span className="h-px w-16 bg-gradient-to-r from-transparent to-white/60 sm:w-24" />
            <RadioMark className="size-4" />
            <span className="h-px w-16 bg-gradient-to-l from-transparent to-white/60 sm:w-24" />
          </div>

          {/* A div, not a p: placeholder covers render as divs. */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-lg font-semibold tracking-[-0.02em] text-white sm:text-2xl">
            Every episode,
            <AvatarStack stations={stations} />
            on shuffle.
          </div>

          <h1 className="headline text-sky-gradient mt-4 pb-3 text-[3.4rem] sm:text-[5.5rem] lg:text-[7rem]">
            Your podcast,
            <br />
            on the <span className="font-serif font-normal tracking-[-0.02em] italic">radio.</span>
          </h1>

          <p className="mt-4 max-w-xl text-lg text-white/85 sm:text-xl">
            Turn any podcast into a 24/7 internet radio station that plays its episodes on shuffle. Live in about a
            minute.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="btn-white btn-lg">
              Start your station
            </Link>
            <Link href={featured ? `/s/${featured.slug}` : '/stations'} className="btn-glass btn-lg">
              <Play className="size-4" fill="currentColor" aria-hidden /> Hear one live
            </Link>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm font-medium text-white/80">
            <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.25)]" aria-hidden />
            {stations.length > 0
              ? `${stations.length} station${stations.length === 1 ? '' : 's'} on the dial`
              : 'Free to start on Zeno'}
          </p>

          <Showcase station={featured} />
        </div>
      </Sky>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5">
        <section aria-label="Where it plays" className="py-6 text-center">
          <p className="eyebrow text-faint">Plays wherever there’s internet radio</p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 font-display text-xl font-semibold tracking-[-0.04em] text-muted">
            <li>Web browsers</li>
            <li>VLC</li>
            <li>Apple Music</li>
            <li>Zeno.FM</li>
            <li>Radio apps</li>
          </ul>
        </section>

        <section id="how" className="scroll-mt-8 pt-28">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow text-accent">How it works</p>
              <h2 className="section-title mt-3">
                From feed to <span className="font-serif font-normal tracking-[-0.02em] italic">frequency</span> in four
                steps.
              </h2>
              <p className="mt-5 max-w-sm text-muted">
                No studio, no scheduling, no re-uploading. If your episodes are online, they can be on the air.
              </p>
            </div>
            <ol className="card divide-y divide-hairline">
              {STEPS.map((s, i) => (
                <li key={i} className="flex gap-6 px-6 py-6 sm:px-8">
                  <span className="headline w-10 shrink-0 text-3xl text-accent">0{i + 1}</span>
                  <p className="pt-1 leading-relaxed text-muted">{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="scroll-mt-8 pt-32">
          <div className="text-center">
            <p className="eyebrow text-accent">Why radio</p>
            <h2 className="section-title mx-auto mt-3 max-w-3xl">A podcast is a playlist. Let it play.</h2>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="card p-7 sm:p-8">
                <span className="grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="headline mt-6 text-2xl text-fg">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="stations" className="scroll-mt-8 pt-32">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-accent">On the dial</p>
              <h2 className="section-title mt-3">Tune in right now.</h2>
            </div>
            {stations.length > 0 && (
              <Link href="/stations" className="btn-secondary">
                All stations <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
          {stations.length === 0 ? (
            <div className="card mt-10 flex flex-col items-center gap-4 px-6 py-16 text-center">
              <h3 className="headline text-3xl">Nothing on the dial yet.</h3>
              <p className="max-w-md text-muted">Be the first: turn a podcast into a station in about a minute.</p>
              <Link href="/signup" className="btn-primary">
                Start your station
              </Link>
            </div>
          ) : (
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {stations.slice(0, 3).map((s) => (
                <li key={s.id}>
                  <StationCard station={s} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="faq" className="scroll-mt-8 pt-32">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow text-accent">FAQ</p>
              <h2 className="section-title mt-3">Good questions.</h2>
            </div>
            <div className="card divide-y divide-hairline">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group px-6 sm:px-8">
                  <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-lg font-semibold tracking-[-0.02em] text-fg">
                    {q}
                    <span
                      className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-muted transition-transform group-open:rotate-45"
                      aria-hidden
                    >
                      +
                    </span>
                  </summary>
                  <p className="-mt-1 pb-6 leading-relaxed text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="built-with" aria-labelledby="built-with-title" className="scroll-mt-8 pt-32">
          <div className="card flex flex-col gap-8 p-7 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
                <Plug className="size-5" aria-hidden />
              </span>
              <div>
                <p className="eyebrow text-accent">Built with the Zeno MCP</p>
                <h2 id="built-with-title" className="headline mt-3 text-3xl text-fg sm:text-4xl">
                  This site was built using the Zeno MCP.
                </h2>
                <p className="mt-3 max-w-xl leading-relaxed text-muted">
                  Its radio stations run on the Zeno API. Connect the MCP to your own AI assistant and build
                  something like it.
                </p>
              </div>
            </div>
            <a href="https://podcast-mcp.zenomedia.com/" className="btn-primary btn-lg shrink-0 self-start lg:self-auto">
              <Plug className="size-4" aria-hidden /> Get the Zeno MCP
            </a>
          </div>
        </section>

        <section className="pt-36">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="headline text-5xl sm:text-7xl">
              Every episode deserves
              <br />
              <span className="text-faint">
                another <span className="font-serif font-normal tracking-[-0.02em] italic">play.</span>
              </span>
            </h2>
            <Link href="/signup" className="btn-primary btn-lg shrink-0 self-start sm:self-auto">
              Start your station <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

/** A few station covers as little round avatars, inline in the hero line. */
function AvatarStack({ stations }: { stations: PublicStation[] }) {
  const picks = stations.slice(0, 3)
  return (
    <span className="inline-flex items-center" aria-hidden>
      {picks.length > 0 ? (
        picks.map((s, i) => (
          <span key={s.id} className="-ml-2 size-8 overflow-hidden rounded-full ring-2 ring-white/90 first:ml-0" style={{ zIndex: 3 - i }}>
            <Cover src={s.cover_url} alt="" className="size-full rounded-none" />
          </span>
        ))
      ) : (
        <span className="grid size-8 place-items-center rounded-full bg-white/20 ring-2 ring-white/80">
          <RadioMark className="size-4 text-white" />
        </span>
      )}
    </span>
  )
}

/** The product shot under the hero: a live station, as a sleek receiver card. */
function Showcase({ station }: { station: PublicStation | null }) {
  const title = station?.title ?? 'Your Show Radio'
  const freq = station ? frequency(station.slug) : '98.7'
  const body = (
    <>
      <Cover src={station?.cover_url} alt={title} className="size-24 shrink-0 sm:size-32" />
      <div className="min-w-0 flex-1 text-left">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
            {station ? 'Featured station' : 'Your station here'}
          </span>
          <span className="font-mono text-xs text-muted">{freq} FM</span>
        </div>
        <p className="headline mt-3 truncate text-2xl text-fg sm:text-3xl">{title}</p>
        {station ? (
          <NowPlayingLine stationId={station.id} className="mt-1.5" />
        ) : (
          <p className="mt-1.5 truncate text-sm text-muted">Episode 12, on shuffle</p>
        )}
        <Dial freq={freq} className="mt-4 hidden w-full sm:block" />
      </div>
      <span className="hidden size-14 shrink-0 place-items-center self-center rounded-full bg-btn text-btn-fg transition-transform group-hover:scale-105 sm:grid">
        {station ? <Play className="ml-0.5 size-6" fill="currentColor" aria-hidden /> : <ArrowUpRight className="size-6" aria-hidden />}
      </span>
    </>
  )
  const className =
    'group mt-20 flex w-full max-w-3xl items-center gap-5 rounded-[32px] bg-surface/95 p-4 shadow-float ring-1 ring-white/40 backdrop-blur sm:gap-7 sm:p-5'
  return station ? (
    <Link href={`/s/${station.slug}`} className={className} aria-label={`Listen to ${title} live`}>
      {body}
    </Link>
  ) : (
    <Link href="/signup" className={className} aria-label="Start your station">
      {body}
    </Link>
  )
}
