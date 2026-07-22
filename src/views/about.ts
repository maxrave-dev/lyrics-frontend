import { el } from '../ui/dom'
import { icon } from '../ui/icons'
import { CONTACT_EMAIL, contactMailto } from '../config'
import type { View } from '../router'

export function renderAbout(host: HTMLElement): View {
  const removalMailto = contactMailto({
    subject: 'SimpMusic Lyrics — content removal request',
    body: 'Please include the YouTube video ID(s) or link(s) of the entries concerned:\n\n',
  })

  host.appendChild(
    el(
      'div',
      { class: 'page about' },
      el(
        'header',
        { class: 'page__head' },
        el('p', { class: 'page__eyebrow' }, 'About'),
        el('h1', { class: 'page__title' }, 'An open library of community lyrics'),
        el(
          'p',
          { class: 'page__lede' },
          'SimpMusic Lyrics is a search window into a free, community-contributed lyrics database — built by the people who use the open-source SimpMusic music app.',
        ),
      ),
      el(
        'div',
        { class: 'about__grid' },
        infoCard('note', 'What it is', [
          'An open, community-contributed database of song lyrics, populated by users of the open-source SimpMusic app.',
          'It is YouTube Music–first: every entry is keyed by a YouTube video ID and may include plain lyrics, time-synced lyrics (LRC), and community translations.',
        ]),
        infoCard('globe', 'Purpose & limits', [
          'This site is a read-only search interface. Data is provided for educational and personal, non-commercial use only.',
          'Lyrics are contributed by the community and are not verified for accuracy or licensing. They remain the property of their respective rights holders.',
        ]),
      ),
      el(
        'section',
        { class: 'removal', 'aria-labelledby': 'removal-title' },
        el(
          'div',
          { class: 'removal__body' },
          el('h2', { class: 'removal__title', id: 'removal-title' }, 'Content removal & DMCA'),
          el(
            'p',
            { class: 'removal__text' },
            'If you are a rights holder, you can request partial or full removal of content. We take these requests seriously and act on valid ones.',
          ),
          el(
            'p',
            { class: 'removal__text' },
            'Email us and include the YouTube video ID(s) or link(s) of the entries concerned so we can locate them quickly.',
          ),
        ),
        el(
          'a',
          { class: 'btn btn--primary', href: removalMailto },
          icon('external'),
          `Email ${CONTACT_EMAIL}`,
        ),
      ),
      el(
        'p',
        { class: 'about__note' },
        'The public API is in an alpha phase and may change without notice.',
      ),
    ),
  )
  return {}
}

function infoCard(glyph: string, title: string, paragraphs: string[]): HTMLElement {
  return el(
    'article',
    { class: 'info-card' },
    el('div', { class: 'info-card__icon', 'aria-hidden': 'true' }, icon(glyph)),
    el('h2', { class: 'info-card__title' }, title),
    ...paragraphs.map((text) => el('p', { class: 'info-card__text' }, text)),
  )
}
