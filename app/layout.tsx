import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Inter, Instrument_Serif } from 'next/font/google'
import './globals.css'

const heading = Geist({ variable: '--font-heading', subsets: ['latin'] })
const body = Inter({ variable: '--font-body', subsets: ['latin'] })
const accent = Instrument_Serif({ variable: '--font-accent', subsets: ['latin'], weight: '400', style: ['normal', 'italic'] })
const code = Geist_Mono({ variable: '--font-code', subsets: ['latin'] })

export const metadata: Metadata = {
  title: { default: 'Zeno Podcast to Radio: your podcast, on air 24/7', template: '%s · Zeno Podcast to Radio' },
  description:
    'Turn any podcast into a 24/7 internet radio station that plays its episodes on shuffle. Free to start, live in a minute.',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1c47c9' },
    { media: '(prefers-color-scheme: dark)', color: '#030817' },
  ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${heading.variable} ${body.variable} ${accent.variable} ${code.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  )
}
