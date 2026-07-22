import { el } from './dom'
import { contactMailto } from '../config'
import type { RouteName } from '../router'

// Builds the persistent chrome (sticky nav + footer) and the main region views
// render into. The contact address is pulled from config so it lives in one
// place. Returns the main element and an active-route setter for the nav.

export interface Chrome {
  main: HTMLElement
  setActive: (name: RouteName) => void
}

const NAV_LINKS: ReadonlyArray<{ name: RouteName; href: string; label: string }> = [
  { name: 'search', href: '#/search', label: 'Search' },
  { name: 'docs', href: '#/docs', label: 'API Docs' },
  { name: 'about', href: '#/about', label: 'About' },
]

export function buildChrome(root: HTMLElement): Chrome {
  const anchors = new Map<RouteName, HTMLAnchorElement>()
  const navList = el('nav', { class: 'nav__links', 'aria-label': 'Primary' })
  for (const link of NAV_LINKS) {
    const anchor = el('a', { class: 'nav__link', href: link.href }, link.label)
    anchors.set(link.name, anchor)
    navList.appendChild(anchor)
  }

  const header = el(
    'header',
    { class: 'nav' },
    el(
      'div',
      { class: 'nav__inner shell' },
      el(
        'a',
        { class: 'wordmark', href: '#/search', 'aria-label': 'SimpMusic Lyrics — home' },
        el('img', {
          class: 'wordmark__glyph',
          src: './simpmusic-logo.png',
          alt: '',
          width: '26',
          height: '26',
          'aria-hidden': 'true',
        }),
        el(
          'span',
          { class: 'wordmark__text' },
          'SimpMusic',
          el('span', { class: 'wordmark__accent' }, 'Lyrics'),
        ),
      ),
      el('div', { class: 'nav__end' }, navList),
    ),
  )

  const main = el('main', { class: 'main shell', id: 'app', tabindex: '-1' })

  const footer = el(
    'footer',
    { class: 'footer' },
    el(
      'div',
      { class: 'footer__inner shell' },
      el('p', { class: 'footer__line' }, 'Community database · Educational & non-commercial use only'),
      el(
        'nav',
        { class: 'footer__links', 'aria-label': 'Footer' },
        el('a', { class: 'footer__link', href: '#/about' }, 'About & removals'),
        el('a', { class: 'footer__link', href: contactMailto() }, 'DMCA / contact'),
      ),
    ),
  )

  root.replaceChildren(header, main, footer)

  function setActive(name: RouteName): void {
    for (const [key, anchor] of anchors) {
      const isActive = key === name || (name === 'video' && key === 'search')
      anchor.classList.toggle('nav__link--active', isActive)
      if (isActive) anchor.setAttribute('aria-current', 'page')
      else anchor.removeAttribute('aria-current')
    }
  }

  return { main, setActive }
}
