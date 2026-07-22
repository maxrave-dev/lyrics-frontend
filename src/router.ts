import { el } from './ui/dom'

// Tiny hash router with lazy-loaded views. Each view is code-split so the
// default (search) route ships the smallest possible initial bundle.

export type RouteName = 'search' | 'video' | 'docs' | 'about'

export interface Route {
  name: RouteName
  params: Record<string, string>
  query: URLSearchParams
}

export interface View {
  dispose?: () => void
}

export type ViewRenderer = (host: HTMLElement, route: Route) => Promise<View | void> | View | void

const loaders: Record<RouteName, () => Promise<ViewRenderer>> = {
  search: () => import('./views/search').then((m) => m.renderSearch),
  video: () => import('./views/detail').then((m) => m.renderDetail),
  docs: () => import('./views/docs').then((m) => m.renderDocs),
  about: () => import('./views/about').then((m) => m.renderAbout),
}

export function parseHash(rawHash: string): Route {
  const hash = rawHash.replace(/^#/, '')
  const [pathPart = '', queryPart = ''] = hash.split('?')
  const segments = pathPart.split('/').filter((segment) => segment !== '')
  const query = new URLSearchParams(queryPart)
  const head = segments[0] ?? ''
  const second = segments[1]
  if (head === 'video' && second) {
    return { name: 'video', params: { videoId: decodeURIComponent(second) }, query }
  }
  if (head === 'docs') return { name: 'docs', params: {}, query }
  if (head === 'about') return { name: 'about', params: {}, query }
  return { name: 'search', params: {}, query }
}

export interface Router {
  start: () => void
}

export function createRouter(host: HTMLElement, onRoute: (route: Route) => void): Router {
  let current: View | undefined
  let token = 0

  async function handle(): Promise<void> {
    const route = parseHash(window.location.hash)
    const active = ++token
    current?.dispose?.()
    current = undefined
    onRoute(route)

    let renderer: ViewRenderer
    try {
      renderer = await loaders[route.name]()
    } catch {
      if (active === token) host.replaceChildren(loadFailed())
      return
    }
    if (active !== token) return

    host.replaceChildren()
    window.scrollTo({ top: 0, behavior: 'auto' })
    host.focus({ preventScroll: true })
    const result = await renderer(host, route)
    if (active !== token) {
      result?.dispose?.()
      return
    }
    current = result ?? undefined
  }

  return {
    start() {
      if (window.location.hash === '' || window.location.hash === '#') {
        window.history.replaceState(null, '', '#/search')
      }
      window.addEventListener('hashchange', () => {
        void handle()
      })
      void handle()
    },
  }
}

function loadFailed(): HTMLElement {
  return el(
    'div',
    { class: 'state state--error' },
    el('h2', { class: 'state__title' }, 'This section failed to load.'),
    el('p', { class: 'state__message' }, 'Please check your connection and refresh the page.'),
  )
}
