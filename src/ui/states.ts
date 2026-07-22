import { el } from './dom'
import { icon } from './icons'

// Reusable empty / no-results / error blocks shared by the search and detail
// views, so every async surface has a designed state.

interface StateConfig {
  variant?: 'default' | 'error'
  glyph?: string
  title: string
  message?: string
  action?: HTMLElement
}

export function stateBlock(config: StateConfig): HTMLElement {
  const { variant = 'default', glyph, title, message, action } = config
  return el(
    'div',
    { class: `state state--${variant}` },
    glyph ? el('div', { class: 'state__glyph', 'aria-hidden': 'true' }, icon(glyph)) : null,
    el('h2', { class: 'state__title' }, title),
    message ? el('p', { class: 'state__message' }, message) : null,
    action ?? null,
  )
}

export function retryButton(onRetry: () => void): HTMLButtonElement {
  return el('button', { class: 'btn btn--primary', type: 'button', onClick: onRetry }, 'Try again')
}
