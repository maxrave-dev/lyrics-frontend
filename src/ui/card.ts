import { el } from './dom'
import { icon } from './icons'
import { formatDuration } from './format'
import type { LyricResponse } from '../types'

// A single search result rendered as a flat list row (lrclib-style, no
// thumbnail). The whole row is an anchor to the detail route; the eye glyph is
// a decorative affordance so the row stays the single focusable target.
export function resultRow(lyric: LyricResponse): HTMLElement {
  const subtitle = [lyric.albumName, lyric.artistName].filter(Boolean).join(' - ')
  const status = lyric.syncedLyrics
    ? el('span', { class: 'badge badge--synced' }, 'Synced')
    : el('span', { class: 'badge badge--plain' }, 'Plain')

  return el(
    'a',
    { class: 'row', href: `#/video/${encodeURIComponent(lyric.videoId)}` },
    el(
      'div',
      { class: 'row__main' },
      el('div', { class: 'row__title' }, lyric.songTitle || 'Untitled'),
      el(
        'div',
        { class: 'row__badges' },
        el('span', { class: 'badge badge--dur tnum' }, formatDuration(lyric.durationSeconds)),
        status,
        el(
          'span',
          { class: 'badge badge--vote', title: `${lyric.vote} votes` },
          icon('vote'),
          el('span', { class: 'tnum' }, String(lyric.vote)),
        ),
      ),
      el('div', { class: 'row__sub' }, subtitle || '—'),
    ),
    el('span', { class: 'row__eye', 'aria-hidden': 'true' }, icon('eye')),
  )
}
