import { el } from './dom'

// Transient toast notifications + a resilient clipboard copy helper.

let host: HTMLElement | null = null
let hideTimer: number | undefined
let removeTimer: number | undefined

function ensureHost(): HTMLElement {
  if (host && document.body.contains(host)) return host
  host = el('div', { class: 'toast-host', role: 'status', 'aria-live': 'polite' })
  document.body.appendChild(host)
  return host
}

export function toast(message: string): void {
  const container = ensureHost()
  const node = el('div', { class: 'toast' }, message)
  container.replaceChildren(node)
  window.clearTimeout(hideTimer)
  window.clearTimeout(removeTimer)
  requestAnimationFrame(() => node.classList.add('toast--visible'))
  hideTimer = window.setTimeout(() => {
    node.classList.remove('toast--visible')
    removeTimer = window.setTimeout(() => container.replaceChildren(), 240)
  }, 2200)
}

export async function copyText(text: string, successMessage = 'Copied to clipboard'): Promise<void> {
  const copied = await writeClipboard(text)
  toast(copied ? successMessage : 'Copy failed — please select and copy manually.')
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the legacy execCommand path below.
  }
  try {
    const area = el('textarea', { class: 'visually-hidden', 'aria-hidden': 'true' })
    area.value = text
    document.body.appendChild(area)
    area.select()
    const copied = document.execCommand('copy')
    area.remove()
    return copied
  } catch {
    return false
  }
}
