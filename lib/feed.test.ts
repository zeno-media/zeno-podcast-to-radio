import { describe, expect, it } from 'vitest'
import { assertPublicHttpsUrl, decodeXml, FeedError, parseFeed } from '@/lib/feed'
import { frequency, slugify, stationName } from '@/lib/format'
import { assertStationOwner } from '@/lib/auth-check'

const FEED = `<?xml version="1.0"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel>
  <title><![CDATA[Groovy &amp; Co]]></title>
  <description>Talk &lt;b&gt;radio&lt;/b&gt;</description>
  <itunes:image href="https://cdn.example.com/cover.jpg"/>
  <image><url>https://cdn.example.com/other.jpg</url><title>x</title></image>
  <item>
    <title>Episode &#8220;Two&#8221;</title>
    <guid isPermaLink="false">ep-2</guid>
    <enclosure url="https://cdn.example.com/2.mp3" length="1234" type="audio/mpeg"/>
    <pubDate>Tue, 08 Dec 2026 10:00:00 GMT</pubDate>
  </item>
  <item>
    <title>Video only</title>
    <enclosure url="https://cdn.example.com/v.mp4" type="video/mp4"/>
  </item>
  <item>
    <title>No guid</title>
    <enclosure type="audio/x-m4a" url='https://cdn.example.com/1.m4a'/>
  </item>
</channel>
</rss>`

describe('parseFeed', () => {
  it('reads the channel and audio items', () => {
    const f = parseFeed(FEED)
    expect(f.title).toBe('Groovy & Co')
    expect(f.description).toBe('Talk radio')
    expect(f.coverUrl).toBe('https://cdn.example.com/cover.jpg')
    expect(f.items).toHaveLength(2)
    expect(f.items[0]).toMatchObject({ guid: 'ep-2', title: 'Episode “Two”', audioUrl: 'https://cdn.example.com/2.mp3', size: 1234 })
    expect(f.items[1]).toMatchObject({ guid: 'https://cdn.example.com/1.m4a', title: 'No guid' })
  })

  it('rejects things that are not RSS', () => {
    expect(() => parseFeed('<html><body>hi</body></html>')).toThrow(FeedError)
  })

  it('decodes entities and CDATA', () => {
    expect(decodeXml('<![CDATA[ a & b ]]>')).toBe('a & b')
    expect(decodeXml('caf&#xe9; &quot;x&quot;')).toBe('café "x"')
  })
})

describe('assertPublicHttpsUrl', () => {
  it('accepts public https and rejects the rest', () => {
    expect(assertPublicHttpsUrl('https://feeds.example.com/a.xml').hostname).toBe('feeds.example.com')
    for (const bad of ['http://example.com/feed', 'https://localhost/feed', 'https://127.0.0.1/x', 'https://10.0.0.5/x', 'https://192.168.1.1/x', 'https://172.20.0.1/x', 'https://[::1]/x', 'not a url']) {
      expect(() => assertPublicHttpsUrl(bad), bad).toThrow(FeedError)
    }
  })
})

describe('format', () => {
  it('slugifies like the podcast app', () => {
    expect(slugify('  Café  Society: The Show! ')).toBe('cafe-society-the-show')
    expect(slugify('!!!')).toBe('station')
  })
  it('names stations within Zeno’s limit, without doubling “Radio”', () => {
    expect(stationName('Night Owls')).toBe('Night Owls Radio')
    expect(stationName('Night Owls Radio')).toBe('Night Owls Radio')
    expect(stationName('x'.repeat(200)).length).toBeLessThanOrEqual(100)
    expect(stationName('Night Owls', 2)).toBe('Night Owls Radio 2')
    expect(stationName('Night Owls Radio 3', 4)).toBe('Night Owls Radio 4')
    expect(stationName('x'.repeat(200), 12).length).toBeLessThanOrEqual(100)
    expect(stationName('x'.repeat(200), 12).endsWith(' Radio 12')).toBe(true)
  })
  it('gives a stable FM frequency in range', () => {
    const f = Number(frequency('night-owls'))
    expect(f).toBeGreaterThanOrEqual(88.1)
    expect(f).toBeLessThanOrEqual(107.9)
    expect(frequency('night-owls')).toBe(frequency('night-owls'))
  })
})

describe('assertStationOwner', () => {
  it('hides other people’s stations as not found', () => {
    expect(() => assertStationOwner(null, 'u1')).toThrow('Station not found')
    expect(() => assertStationOwner({ owner_id: 'u2' }, 'u1')).toThrow('Station not found')
    expect(() => assertStationOwner({ owner_id: 'u1' }, 'u1')).not.toThrow()
  })
})
