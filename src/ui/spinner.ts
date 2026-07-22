import { el } from './dom'

export function spinner(label = 'Loading'): HTMLElement {
  return el(
    'div',
    { class: 'spinner', role: 'status', 'aria-label': label },
    el('span', { class: 'spinner__ring', 'aria-hidden': 'true' }),
  )
}
