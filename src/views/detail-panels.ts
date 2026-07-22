import { el } from '../ui/dom'
import { icon } from '../ui/icons'
import { spinner } from '../ui/spinner'
import { copyText, toast } from '../ui/toast'

// The lrclib-style lyrics box: a lighter surface showing the raw text (LRC lines
// with their [mm:ss.xx] timestamps exactly as stored, or plain text) with a
// round floating copy button pinned bottom-right that copies what is shown.
export function lyricsBox(rawText: string, copyToast: string): HTMLElement {
  const text = (rawText ?? '').replace(/[\r\n]+$/, '')
  return el(
    'div',
    { class: 'lyricsbox' },
    el('pre', { class: 'lyricsbox__text' }, text),
    el(
      'button',
      {
        class: 'lyricsbox__copy',
        type: 'button',
        'aria-label': 'Copy lyrics',
        title: 'Copy lyrics',
        onClick: () => {
          if (text.trim() === '') {
            toast('Nothing to copy')
            return
          }
          void copyText(text, copyToast)
        },
      },
      icon('copy'),
    ),
  )
}

export function languageLabel(code: string): string {
  const trimmed = (code ?? '').trim()
  if (trimmed === '') return 'Unknown'
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'language' })
    return names.of(trimmed) ?? trimmed.toUpperCase()
  } catch {
    return trimmed.toUpperCase()
  }
}

export function loadingBlock(): HTMLElement {
  return spinner('Loading lyrics')
}
