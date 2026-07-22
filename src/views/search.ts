import { el } from '../ui/dom'
import { icon } from '../ui/icons'
import { resultRow } from '../ui/card'
import { spinner } from '../ui/spinner'
import { stateBlock, retryButton } from '../ui/states'
import { contactMailto } from '../config'
import { searchEverything } from '../api'
import type { LyricResponse } from '../types'
import type { Route, View } from '../router'

const LIMIT = 20
const DEBOUNCE_MS = 350

export function renderSearch(host: HTMLElement, route: Route): View {
  const initialQuery = (route.query.get('q') ?? '').trim()

  let items: ReadonlyArray<LyricResponse> = []
  let offset = 0
  let done = false
  let loading = false
  let requestToken = 0
  let debounceTimer: number | undefined
  let listEl: HTMLElement | null = null
  let frame: 'home' | 'results' | null = null

  const input = el('input', {
    class: 'searchbar__input',
    type: 'search',
    name: 'q',
    value: initialQuery,
    placeholder: 'Search songs, artists, or lyrics…',
    'aria-label': 'Search lyrics',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    enterkeyhint: 'search',
  })
  const form = el(
    'form',
    { class: 'searchbar', role: 'search' },
    input,
    el('button', { class: 'searchbar__go', type: 'submit', 'aria-label': 'Search' }, icon('search')),
  )
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    handleSubmit()
  })
  input.addEventListener('input', onInput)

  const topArea = el('div', { class: 'searchview__top' })
  const belowArea = el('div', { class: 'searchview__below' })
  const results = el('div', { class: 'results' })
  const moreWrap = el('div', { class: 'results__more' })
  const status = el('div', { class: 'visually-hidden', role: 'status', 'aria-live': 'polite' })
  const heading = el('h1', { class: 'results__heading' })

  const root = el('section', { class: 'searchview', 'aria-label': 'Search' }, topArea, form, belowArea)
  host.appendChild(root)

  function syncUrl(value: string): void {
    const params = new URLSearchParams()
    if (value !== '') params.set('q', value)
    const qs = params.toString()
    window.history.replaceState(null, '', qs ? `#/search?${qs}` : '#/search')
  }

  function showHome(): void {
    frame = 'home'
    items = []
    listEl = null
    done = false
    offset = 0
    root.className = 'searchview searchview--home'
    topArea.replaceChildren(
      el('img', { class: 'home__logo', src: './simpmusic-logo.png', alt: 'SimpMusic', width: '80', height: '80' }),
      el('h1', { class: 'home__wordmark' }, 'SimpMusic Lyrics'),
    )
    belowArea.replaceChildren(
      el(
        'nav',
        { class: 'home__links', 'aria-label': 'More' },
        el('a', { class: 'home__link', href: '#/docs' }, 'API Docs'),
        el('span', { class: 'home__sep', 'aria-hidden': 'true' }, '·'),
        el('a', { class: 'home__link', href: '#/about' }, 'About'),
        el('span', { class: 'home__sep', 'aria-hidden': 'true' }, '·'),
        el('a', { class: 'home__link', href: contactMailto() }, 'DMCA Contact'),
      ),
    )
    status.textContent = ''
  }

  function ensureResults(): void {
    if (frame === 'results') return
    frame = 'results'
    root.className = 'searchview searchview--results'
    topArea.replaceChildren(el('a', { class: 'backlink', href: '#/search' }, icon('back'), 'Back to search'))
    belowArea.replaceChildren(heading, results, status, moreWrap)
  }

  function onInput(): void {
    window.clearTimeout(debounceTimer)
    debounceTimer = window.setTimeout(handleQueryChange, DEBOUNCE_MS)
  }

  function handleQueryChange(): void {
    const value = input.value.trim()
    syncUrl(value)
    if (value === '') {
      showHome()
      return
    }
    void fetchPage(true)
  }

  function handleSubmit(): void {
    window.clearTimeout(debounceTimer)
    const value = input.value.trim()
    syncUrl(value)
    if (value === '') {
      showHome()
      input.focus()
      return
    }
    void fetchPage(true)
  }

  async function fetchPage(reset: boolean): Promise<void> {
    const value = input.value.trim()
    if (value === '') {
      showHome()
      return
    }
    ensureResults()
    if (loading) return
    loading = true
    const active = ++requestToken
    if (reset) {
      offset = 0
      items = []
      done = false
      listEl = null
      heading.replaceChildren('Search for keyword: ', el('b', {}, value))
      results.replaceChildren(spinner('Searching'))
      moreWrap.replaceChildren()
    } else {
      moreWrap.replaceChildren(el('div', { class: 'results__more-loading' }, spinner('Loading more results')))
    }

    const result = await searchEverything(value, LIMIT, offset)
    if (active !== requestToken) return
    loading = false

    if (!result.ok) {
      renderError(result.error.reason, reset)
      return
    }

    const batch = result.data
    const previousCount = items.length
    items = reset ? batch : [...items, ...batch]
    offset = items.length
    done = batch.length < LIMIT

    if (items.length === 0) {
      renderNoResults(value)
      return
    }
    if (reset || !listEl) {
      listEl = el('div', { class: 'results__list' })
      appendRows(0)
      results.replaceChildren(listEl)
    } else {
      appendRows(previousCount)
    }
    renderMore()
    status.textContent = `${items.length} result${items.length === 1 ? '' : 's'}${done ? '' : ', more available'}.`
  }

  function appendRows(fromIndex: number): void {
    if (!listEl) return
    for (let index = fromIndex; index < items.length; index += 1) {
      const lyric = items[index]
      if (lyric) listEl.appendChild(resultRow(lyric))
    }
  }

  function renderMore(): void {
    if (done || items.length === 0) {
      moreWrap.replaceChildren()
      return
    }
    moreWrap.replaceChildren(
      el('button', { class: 'btn btn--ghost', type: 'button', onClick: () => void fetchPage(false) }, 'Load more'),
    )
  }

  function renderError(reason: string, reset: boolean): void {
    if (reset) {
      results.replaceChildren(
        stateBlock({
          variant: 'error',
          glyph: 'alert',
          title: 'Search failed',
          message: reason,
          action: retryButton(() => void fetchPage(true)),
        }),
      )
      moreWrap.replaceChildren()
    } else {
      moreWrap.replaceChildren(
        el('div', { class: 'results__more-error' }, el('p', {}, reason), retryButton(() => void fetchPage(false))),
      )
    }
    status.textContent = reason
  }

  function renderNoResults(value: string): void {
    listEl = null
    results.replaceChildren(
      stateBlock({
        glyph: 'search',
        title: 'No lyrics found',
        message: `Nothing matched “${value}”. Try different words.`,
      }),
    )
    moreWrap.replaceChildren()
    status.textContent = `No results for ${value}.`
  }

  // --- initial render from the URL state ---
  if (initialQuery) {
    void fetchPage(true)
  } else {
    showHome()
  }

  return {
    dispose() {
      window.clearTimeout(debounceTimer)
    },
  }
}
