import { API_BASE } from './config'
import type { ApiResult, LyricResponse, TranslatedLyricResponse } from './types'

// Typed fetch client for the SimpMusic lyrics API. Every call resolves to an
// ApiResult so callers narrow on `.ok` and always have a friendly message.

interface RawApiError {
  code?: unknown
  reason?: unknown
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function friendlyReason(code: number, reason?: string): string {
  if (code === 404) return 'No matching lyrics were found.'
  if (code === 429) return 'Too many requests — please wait a moment and try again.'
  if (code >= 500) return 'The lyrics server had a problem. Please try again shortly.'
  if (reason && reason.trim() !== '') return reason
  if (code === 400) return 'That request looked invalid. Try a different search.'
  return 'Something went wrong while contacting the lyrics server.'
}

function toQuery(params: Record<string, string | number>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) search.set(key, String(value))
  return search.toString()
}

async function request<T>(path: string): Promise<ApiResult<T>> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { headers: { Accept: 'application/json' } })
  } catch {
    return {
      ok: false,
      error: {
        kind: 'network',
        code: 0,
        reason: 'Could not reach the lyrics server. Check your connection and try again.',
      },
    }
  }

  const text = await response.text().catch(() => '')
  let body: unknown = null
  if (text !== '') {
    try {
      body = JSON.parse(text)
    } catch {
      body = null
    }
  }

  // Sealed wrapper: { success: true, data } | { success: false, error }.
  if (isRecord(body)) {
    if (body.success === true && 'data' in body) {
      return { ok: true, data: body.data as T }
    }
    if (body.success === false && isRecord(body.error)) {
      const raw = body.error as RawApiError
      const code = typeof raw.code === 'number' ? raw.code : response.status
      const reason = typeof raw.reason === 'string' ? raw.reason : undefined
      return {
        ok: false,
        error: { kind: code === 404 ? 'notfound' : 'api', code, reason: friendlyReason(code, reason) },
      }
    }
  }

  if (!response.ok) {
    return {
      ok: false,
      error: {
        kind: response.status === 404 ? 'notfound' : 'http',
        code: response.status,
        reason: friendlyReason(response.status),
      },
    }
  }

  return {
    ok: false,
    error: { kind: 'parse', code: response.status, reason: 'The server returned an unexpected response.' },
  }
}

export async function searchEverything(
  q: string,
  limit: number,
  offset: number,
): Promise<ApiResult<LyricResponse[]>> {
  const result = await request<LyricResponse[] | null>(`/search?${toQuery({ q, limit, offset })}`)
  return result.ok ? { ok: true, data: result.data ?? [] } : result
}

export async function getLyricsByVideoId(
  videoId: string,
  limit = 50,
  offset = 0,
): Promise<ApiResult<LyricResponse[]>> {
  const result = await request<LyricResponse | LyricResponse[] | null>(
    `/${encodeURIComponent(videoId)}?${toQuery({ limit, offset })}`,
  )
  if (!result.ok) return result
  const { data } = result
  return { ok: true, data: Array.isArray(data) ? data : data ? [data] : [] }
}

export async function getTranslations(
  videoId: string,
  limit = 50,
  offset = 0,
): Promise<ApiResult<TranslatedLyricResponse[]>> {
  const result = await request<TranslatedLyricResponse[] | null>(
    `/translated/${encodeURIComponent(videoId)}?${toQuery({ limit, offset })}`,
  )
  return result.ok ? { ok: true, data: result.data ?? [] } : result
}
