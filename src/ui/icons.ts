import { rawSvg } from './dom'

// Line-and-fill icon set. Each entry is a trusted static SVG literal rendered
// via rawSvg(). icon() re-parses on every call so each returns a fresh node.

const STROKE =
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'

const ICONS: Record<string, string> = {
  search: `<svg ${STROKE}><circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/></svg>`,
  copy: `<svg ${STROKE}><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V5.5A2.5 2.5 0 0 1 7.5 3H17"/></svg>`,
  check: `<svg ${STROKE}><path d="m5 12.5 4.2 4.2L19 6.8"/></svg>`,
  external: `<svg ${STROKE}><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>`,
  back: `<svg ${STROKE}><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
  alert: `<svg ${STROKE}><path d="M12 3.2 1.8 20.5h20.4z"/><path d="M12 9.5v4.5"/><path d="M12 17.6h.01"/></svg>`,
  globe: `<svg ${STROKE}><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.7 3 2.7 15 0 18"/><path d="M12 3c-2.7 3-2.7 15 0 18"/></svg>`,
  eye: `<svg ${STROKE}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
  vote: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5.5 5 13.5h4.5V19h5v-5.5H19z"/></svg>`,
  note: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.2 3.4a1.4 1.4 0 0 0-1.2-.3L9.4 5.2A1.4 1.4 0 0 0 8.3 6.6v9.1A3.7 3.7 0 1 0 10.3 19V10l8-1.7v4.4A3.7 3.7 0 1 0 20.3 16V4.5a1.4 1.4 0 0 0-.1-1.1z"/></svg>`,
}

export function icon(name: keyof typeof ICONS | string): SVGElement {
  const markup = ICONS[name] ?? ICONS.note
  return rawSvg(markup as string)
}
