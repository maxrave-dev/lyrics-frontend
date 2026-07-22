// Single source of truth for deploy-specific values. Change these constants to
// point the app at a different backend or contact address; nothing else in the
// codebase hardcodes them.

export const API_BASE = 'https://api-lyrics.simpmusic.org/v1'

export const CONTACT_EMAIL = 'contact@maxrave.dev'

// Public, human-facing values surfaced in the Docs view.
export const LINKS = {
  apiOrigin: 'https://api-lyrics.simpmusic.org',
} as const

// Builds a mailto: link for removal / DMCA requests. Kept here so the contact
// address lives in exactly one place. encodeURIComponent yields %20 for spaces,
// which mail clients handle more reliably than the + from URLSearchParams.
export function contactMailto(options: { subject?: string; body?: string } = {}): string {
  const subject = options.subject ?? 'SimpMusic Lyrics — content removal request'
  const params = [`subject=${encodeURIComponent(subject)}`]
  if (options.body) params.push(`body=${encodeURIComponent(options.body)}`)
  return `mailto:${CONTACT_EMAIL}?${params.join('&')}`
}
