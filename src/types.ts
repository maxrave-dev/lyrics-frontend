// Shared domain and result types.
//
// PRIVACY: contributorEmail is declared here to faithfully model the API
// payload, but it is intentionally NEVER read or rendered anywhere in the UI.
// Only the contributor display name is ever shown. This type definition is the
// single place the field name is allowed to appear in source.

export interface LyricResponse {
  id: string
  videoId: string
  songTitle: string
  artistName: string
  albumName: string
  durationSeconds: number
  plainLyric: string
  syncedLyrics?: string | null
  richSyncLyrics?: string | null
  trackType?: string | null
  vote: number
  contributor: string
  contributorEmail: string
}

export interface TranslatedLyricResponse {
  id: string
  videoId: string
  translatedLyric: string
  language: string
  vote: number
  contributor: string
  contributorEmail: string
}

export type ApiErrorKind = 'network' | 'http' | 'api' | 'parse' | 'notfound'

export interface ApiError {
  kind: ApiErrorKind
  code: number
  reason: string
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError }
