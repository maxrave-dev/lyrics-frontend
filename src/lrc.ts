// Minimal, tolerant LRC parser. Handles standard [mm:ss.xx] and [mm:ss:xx]
// timestamps, multiple timestamps on one line, and metadata tags. Malformed
// input is degraded to untimed text rather than throwing.

export interface LrcLine {
  time: number | null
  text: string
}

// Global variant for iterating / stripping all tags on a line.
const TIME_TAG_G = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
// Non-global variant for stateless presence checks.
const TIME_TAG = /\[\d{1,2}:\d{1,2}(?:[.:]\d{1,3})?\]/
// Metadata tags such as [ar:Artist], [ti:Title], [length:03:12].
const META_TAG = /^\[[a-zA-Z]+:.*\]$/

function toSeconds(match: RegExpMatchArray): number {
  const minutes = Number(match[1])
  const seconds = Number(match[2])
  const fraction = match[3] ? Number(match[3].padEnd(3, '0').slice(0, 3)) / 1000 : 0
  return minutes * 60 + seconds + fraction
}

export function parseLrc(raw: string | null | undefined): LrcLine[] {
  if (!raw) return []
  const lines: LrcLine[] = []
  for (const rawLine of raw.split(/\r?\n/)) {
    const times = [...rawLine.matchAll(TIME_TAG_G)].map(toSeconds)
    const text = rawLine.replace(TIME_TAG_G, '').trim()
    if (times.length === 0) {
      if (text === '' || META_TAG.test(rawLine.trim())) continue
      lines.push({ time: null, text })
      continue
    }
    for (const time of times) lines.push({ time, text })
  }
  return lines.sort(
    (a, b) => (a.time ?? Number.POSITIVE_INFINITY) - (b.time ?? Number.POSITIVE_INFINITY),
  )
}

export function hasTimestamps(raw: string | null | undefined): boolean {
  return typeof raw === 'string' && TIME_TAG.test(raw)
}

// Reading-friendly plain text with timestamps and metadata removed. Used to
// render translated lyrics (which arrive as LRC) as clean, readable rows.
export function stripTimestamps(raw: string | null | undefined): string {
  if (!raw) return ''
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(TIME_TAG_G, '').trim())
    .filter((line) => line !== '' && !META_TAG.test(line))
    .join('\n')
}
