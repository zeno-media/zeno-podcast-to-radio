/** URL-safe slug, same rule as the podcast app's shows. */
export function slugify(s: string): string {
  return (
    s
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/g, '') || 'station'
  )
}

/** A made-up FM frequency for a station, stable for its slug: 88.1 to 107.9, odd tenths like real US FM. */
export function frequency(slug: string): string {
  let h = 0
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) | 0
  const steps = Math.abs(h) % 100 // 100 channels, 0.2 MHz apart
  return (88.1 + steps * 0.2).toFixed(1)
}

/**
 * "Something Radio", trimmed to Zeno's 100-character station name limit.
 * Pass n > 1 for "Something Radio 2", "… 3": Zeno station names must be unique in the project.
 */
export function stationName(title: string, n = 1): string {
  const base = title.trim().replace(/\s+radio(\s+\d+)?$/i, '')
  const suffix = n > 1 ? ` Radio ${n}` : ' Radio'
  return `${base.slice(0, 100 - suffix.length)}${suffix}`
}
