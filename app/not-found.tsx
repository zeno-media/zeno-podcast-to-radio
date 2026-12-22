import Link from 'next/link'
import { Sky } from '@/components/sky'
import { SiteHeader } from '@/components/site-header'

export default function NotFound() {
  return (
    <Sky className="flex min-h-dvh flex-1 flex-col" id="nf-sky">
      <SiteHeader onSky />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 py-24 text-center">
        <p className="font-mono text-sm text-white/80">Nothing on this frequency</p>
        <h1 className="headline text-sky-gradient mt-3 pb-2 text-7xl sm:text-8xl">Static.</h1>
        <p className="mt-4 text-lg text-white/85">That station isn’t broadcasting, or never was.</p>
        <Link href="/stations" className="btn-white btn-lg mt-10">
          Back to the dial
        </Link>
      </main>
    </Sky>
  )
}
