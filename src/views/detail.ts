import { el } from '../ui/dom'
import { icon } from '../ui/icons'
import { spinner } from '../ui/spinner'
import { stateBlock, retryButton } from '../ui/states'
import { copyText } from '../ui/toast'
import { formatDuration, ytMusicUrl } from '../ui/format'
import { getLyricsByVideoId, getTranslations } from '../api'
import { lyricsBox, languageLabel, loadingBlock } from './detail-panels'
import type { LyricResponse, TranslatedLyricResponse } from '../types'
import type { Route, View } from '../router'

type TabId = 'synced' | 'plain' | 'translations'
const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: 'synced', label: 'Synced lyrics' },
  { id: 'plain', label: 'Plain lyrics' },
  { id: 'translations', label: 'Translations' },
]

export function renderDetail(host: HTMLElement, route: Route): View {
  const videoId = route.params.videoId ?? ''
  let disposed = false
  const container = el('div', { class: 'detail shell' })
  host.appendChild(container)
  container.appendChild(loadingBlock())

  void load()

  async function load(): Promise<void> {
    container.replaceChildren(loadingBlock())
    const result = await getLyricsByVideoId(videoId)
    if (disposed) return
    if (!result.ok) {
      container.replaceChildren(
        backLink(),
        stateBlock({
          variant: 'error',
          glyph: 'alert',
          title: 'Could not load lyrics',
          message: result.error.reason,
          action: retryButton(() => void load()),
        }),
      )
      return
    }
    const versions = [...result.data].sort((a, b) => b.vote - a.vote)
    if (versions.length === 0) {
      container.replaceChildren(
        backLink(),
        stateBlock({
          glyph: 'note',
          title: 'No lyrics for this video',
          message: 'There are no contributed lyrics for this video ID yet.',
        }),
      )
      return
    }
    renderLoaded(versions)
  }

  function renderLoaded(versions: ReadonlyArray<LyricResponse>): void {
    let selected = 0
    let activeTab: TabId = versions[0]?.syncedLyrics ? 'synced' : 'plain'
    let translations: TranslatedLyricResponse[] | null = null
    let translationsError: string | null = null
    let translationsLoading = false
    let activeLang = 0

    const header = el('header', { class: 'detail__head' })
    const versionBar = el('div', { class: 'detail__versions' })
    const toggle = el('div', { class: 'toggle', role: 'tablist', 'aria-label': 'Lyric format' })
    const panel = el('div', { class: 'detail__panel', id: 'detail-panel', role: 'tabpanel', tabindex: '0' })
    const tabButtons = new Map<TabId, HTMLButtonElement>()

    container.replaceChildren(backLink(), header, versionBar, toggle, panel)
    buildToggle()
    renderHeader()
    renderVersions()
    renderPanel()

    function current(): LyricResponse {
      return versions[selected] ?? versions[0]!
    }

    function renderHeader(): void {
      const lyric = current()
      const subtitle = [lyric.albumName, lyric.artistName].filter(Boolean).join(' - ')
      header.replaceChildren(
        el('h1', { class: 'detail__title' }, lyric.songTitle || 'Untitled'),
        el('p', { class: 'detail__artist' }, subtitle || '—'),
        el(
          'div',
          { class: 'detail__facts' },
          el('span', { class: 'badge badge--dur tnum' }, formatDuration(lyric.durationSeconds)),
          lyric.trackType ? el('span', { class: 'badge badge--type' }, lyric.trackType) : null,
          el('span', { class: 'badge badge--vote' }, icon('vote'), el('span', { class: 'tnum' }, String(lyric.vote))),
          el('span', { class: 'detail__credit' }, `Contributed by ${lyric.contributor || 'anonymous'}`),
        ),
        el(
          'div',
          { class: 'detail__actions' },
          el(
            'a',
            {
              class: 'btn btn--ghost btn--sm',
              href: ytMusicUrl(lyric.videoId),
              target: '_blank',
              rel: 'noopener noreferrer',
            },
            icon('external'),
            'Open in YouTube Music',
          ),
          el(
            'button',
            {
              class: 'chip chip--id',
              type: 'button',
              title: 'Copy video ID',
              onClick: () => void copyText(lyric.videoId, 'Video ID copied'),
            },
            el('span', { class: 'chip__mono' }, lyric.videoId),
            icon('copy'),
          ),
        ),
      )
    }

    function renderVersions(): void {
      if (versions.length <= 1) {
        versionBar.replaceChildren()
        return
      }
      versionBar.replaceChildren(
        el('span', { class: 'detail__versions-label' }, `${versions.length} versions`),
        ...versions.map((lyric, index) =>
          el(
            'button',
            {
              class: `version${index === selected ? ' version--active' : ''}`,
              type: 'button',
              'aria-pressed': String(index === selected),
              onClick: () => selectVersion(index),
            },
            el('span', { class: 'version__contributor' }, lyric.contributor || 'anonymous'),
            el('span', { class: 'version__vote tnum' }, `▲ ${lyric.vote}`),
            lyric.syncedLyrics ? el('span', { class: 'version__synced', title: 'Has synced lyrics' }, '♪') : null,
          ),
        ),
      )
    }

    function selectVersion(index: number): void {
      if (index === selected) return
      selected = index
      if (activeTab === 'synced' && !current().syncedLyrics) activeTab = 'plain'
      renderHeader()
      renderVersions()
      updateToggle()
      renderPanel()
    }

    function buildToggle(): void {
      toggle.replaceChildren()
      tabButtons.clear()
      for (const tab of TABS) {
        const button = el(
          'button',
          {
            class: 'toggle__btn',
            type: 'button',
            role: 'tab',
            id: `tab-${tab.id}`,
            'aria-controls': 'detail-panel',
            onClick: () => selectTab(tab.id),
            onKeydown: (event) => onTabKey(event as KeyboardEvent),
          },
          tab.label,
        )
        tabButtons.set(tab.id, button)
        toggle.appendChild(button)
      }
      updateToggle()
    }

    function enabledTabs(): TabId[] {
      return TABS.map((tab) => tab.id).filter((id) => !(id === 'synced' && !current().syncedLyrics))
    }

    function updateToggle(): void {
      const syncedDisabled = !current().syncedLyrics
      for (const [id, button] of tabButtons) {
        const isActive = id === activeTab
        const disabled = id === 'synced' && syncedDisabled
        button.classList.toggle('toggle__btn--active', isActive)
        button.setAttribute('aria-selected', String(isActive))
        button.toggleAttribute('disabled', disabled)
        button.setAttribute('aria-disabled', String(disabled))
        button.tabIndex = isActive ? 0 : -1
        if (disabled) button.title = 'No time-synced lyrics for this version'
        else button.removeAttribute('title')
      }
    }

    function selectTab(id: TabId): void {
      if (id === 'synced' && !current().syncedLyrics) return
      activeTab = id
      updateToggle()
      renderPanel()
      tabButtons.get(id)?.focus()
    }

    function onTabKey(event: KeyboardEvent): void {
      const order = enabledTabs()
      const index = order.indexOf(activeTab)
      let next: TabId | undefined
      if (event.key === 'ArrowRight') next = order[(index + 1) % order.length]
      else if (event.key === 'ArrowLeft') next = order[(index - 1 + order.length) % order.length]
      else if (event.key === 'Home') next = order[0]
      else if (event.key === 'End') next = order[order.length - 1]
      if (next) {
        event.preventDefault()
        selectTab(next)
      }
    }

    function renderPanel(): void {
      panel.setAttribute('aria-labelledby', `tab-${activeTab}`)
      const lyric = current()
      if (activeTab === 'synced') {
        const raw = lyric.syncedLyrics ?? ''
        panel.replaceChildren(
          raw.trim() === ''
            ? stateBlock({ glyph: 'note', title: 'No synced lyrics', message: 'This version has no time-synced lyrics.' })
            : lyricsBox(raw, 'Synced lyrics copied'),
        )
      } else if (activeTab === 'plain') {
        const raw = lyric.plainLyric ?? ''
        panel.replaceChildren(
          raw.trim() === ''
            ? stateBlock({ glyph: 'note', title: 'No plain lyrics', message: 'This version has no plain-text lyrics.' })
            : lyricsBox(raw, 'Plain lyrics copied'),
        )
      } else {
        renderTranslations()
      }
    }

    function renderTranslations(): void {
      if (translationsLoading) {
        panel.replaceChildren(spinner('Loading translations'))
        return
      }
      if (translationsError) {
        panel.replaceChildren(
          stateBlock({
            variant: 'error',
            glyph: 'alert',
            title: 'Could not load translations',
            message: translationsError,
            action: retryButton(() => void loadTranslations()),
          }),
        )
        return
      }
      if (translations === null) {
        void loadTranslations()
        panel.replaceChildren(spinner('Loading translations'))
        return
      }
      if (translations.length === 0) {
        panel.replaceChildren(
          stateBlock({
            glyph: 'globe',
            title: 'No translations yet',
            message: 'No community translations have been contributed for this song.',
          }),
        )
        return
      }
      const sorted = [...translations].sort((a, b) => b.vote - a.vote)
      if (activeLang >= sorted.length) activeLang = 0
      const pills = el('div', { class: 'lang-pills', role: 'group', 'aria-label': 'Translation languages' })
      sorted.forEach((entry, index) =>
        pills.appendChild(
          el(
            'button',
            {
              class: `chip chip--lang${index === activeLang ? ' chip--lang-active' : ''}`,
              type: 'button',
              'aria-pressed': String(index === activeLang),
              onClick: () => {
                activeLang = index
                renderPanel()
              },
            },
            languageLabel(entry.language),
            el('span', { class: 'chip__vote tnum' }, `▲ ${entry.vote}`),
          ),
        ),
      )
      const active = sorted[activeLang]!
      const raw = active.translatedLyric ?? ''
      panel.replaceChildren(
        pills,
        el('p', { class: 'lyric__credit' }, `Contributed by ${active.contributor || 'anonymous'}`),
        raw.trim() === ''
          ? stateBlock({ glyph: 'globe', title: 'Empty translation', message: 'This translation has no readable text.' })
          : lyricsBox(raw, 'Translation copied'),
      )
    }

    async function loadTranslations(): Promise<void> {
      if (translationsLoading) return
      translationsLoading = true
      translationsError = null
      if (activeTab === 'translations') renderPanel()
      const result = await getTranslations(current().videoId)
      if (disposed) return
      translationsLoading = false
      if (result.ok) {
        translations = result.data
        translationsError = null
      } else {
        translations = null
        translationsError = result.error.reason
      }
      if (activeTab === 'translations') renderPanel()
    }
  }

  function backLink(): HTMLElement {
    return el(
      'a',
      {
        class: 'backlink',
        href: '#/search',
        onClick: (event) => {
          if (window.history.length > 1) {
            event.preventDefault()
            window.history.back()
          }
        },
      },
      icon('back'),
      'Back',
    )
  }

  return {
    dispose() {
      disposed = true
    },
  }
}
