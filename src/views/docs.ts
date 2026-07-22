import spec from '../data/openapi.json'
import { el } from '../ui/dom'
import { icon } from '../ui/icons'
import { copyText } from '../ui/toast'
import { LINKS } from '../config'
import {
  jsonSchema,
  renderSchema,
  propsTable,
  typeLabel,
  th,
  type OpenApiSpec,
  type Operation,
  type Parameter,
} from './docs-schema'
import type { View } from '../router'

const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const
interface OpEntry {
  method: string
  path: string
  op: Operation
}

export function renderDocs(host: HTMLElement): View {
  const api = spec as unknown as OpenApiSpec
  host.appendChild(
    el('div', { class: 'page docs' }, docsHead(), overview(), endpointsSection(api), schemasSection(api)),
  )
  return {}
}

function docsHead(): HTMLElement {
  return el(
    'header',
    { class: 'page__head' },
    el('p', { class: 'page__eyebrow' }, 'API Reference'),
    el('h1', { class: 'page__title' }, 'Lyrics API'),
    el(
      'p',
      { class: 'page__lede' },
      'Generated from the service’s OpenAPI specification — the single source of truth. GET endpoints are public; write endpoints require authentication.',
    ),
  )
}

function overview(): HTMLElement {
  const curl = `curl ${LINKS.apiOrigin}/v1/dQw4w9WgXcQ`
  return el(
    'section',
    { class: 'docs__overview' },
    el(
      'div',
      { class: 'baseurl' },
      el(
        'div',
        { class: 'baseurl__main' },
        el('p', { class: 'baseurl__label' }, 'Base URL'),
        el('code', { class: 'baseurl__url' }, LINKS.apiOrigin),
        el('p', { class: 'baseurl__note' }, 'The spec lists an http:// server URL; always call https:// in production.'),
      ),
    ),
    el(
      'div',
      { class: 'callouts' },
      callout('Public reads', 'All GET endpoints are public and need no authentication. Write endpoints (POST) require HMAC authentication.'),
      callout('Alpha phase', 'This API is in an alpha phase and may change without notice.'),
    ),
    el(
      'div',
      { class: 'curl' },
      el(
        'div',
        { class: 'curl__head' },
        el('span', { class: 'curl__title' }, 'Try a GET request'),
        el(
          'button',
          { class: 'btn btn--ghost btn--sm', type: 'button', onClick: () => void copyText(curl, 'curl command copied') },
          icon('copy'),
          'Copy',
        ),
      ),
      el('pre', { class: 'curl__code' }, curl),
    ),
  )
}

function callout(title: string, body: string): HTMLElement {
  return el(
    'div',
    { class: 'callout' },
    el('h4', { class: 'callout__title' }, title),
    el('p', { class: 'callout__text' }, body),
  )
}

function endpointsSection(api: OpenApiSpec): HTMLElement {
  const section = el('section', { class: 'docs__section', 'aria-label': 'Endpoints' })
  for (const [tag, ops] of groupByTag(api)) {
    section.appendChild(el('h2', { class: 'docs__group-title' }, tag))
    const list = el('div', { class: 'op-list' })
    for (const entry of ops) list.appendChild(operationCard(entry, api))
    section.appendChild(list)
  }
  return section
}

function collectOps(api: OpenApiSpec): OpEntry[] {
  const entries: OpEntry[] = []
  for (const [path, item] of Object.entries(api.paths)) {
    for (const method of METHODS) {
      const op = item[method]
      if (op) entries.push({ method, path, op })
    }
  }
  return entries
}

function groupByTag(api: OpenApiSpec): Map<string, OpEntry[]> {
  const groups = new Map<string, OpEntry[]>()
  for (const entry of collectOps(api)) {
    const tag = entry.op.tags?.[0] ?? 'Other'
    const list = groups.get(tag) ?? []
    list.push(entry)
    groups.set(tag, list)
  }
  return groups
}

function operationCard(entry: OpEntry, api: OpenApiSpec): HTMLElement {
  const { method, path, op } = entry
  const body = el('div', { class: 'op__body' })
  if (op.description) body.appendChild(el('p', { class: 'op__desc' }, op.description))
  if (op.parameters && op.parameters.length > 0) body.appendChild(paramsTable(op.parameters))

  const requestSchema = jsonSchema(op.requestBody?.content)
  if (requestSchema) {
    body.appendChild(
      el(
        'div',
        { class: 'op__section' },
        el(
          'h4',
          { class: 'op__section-title' },
          'Request body',
          op.requestBody?.required ? el('span', { class: 'req' }, 'required') : null,
        ),
        renderSchema(requestSchema, api),
      ),
    )
  }
  body.appendChild(responsesBlock(op, api))

  return el(
    'details',
    { class: 'op' },
    el(
      'summary',
      { class: 'op__summary' },
      methodChip(method),
      pathParts(path),
      el('span', { class: 'op__label' }, op.summary ?? op.operationId ?? ''),
      el('span', { class: 'op__chevron', 'aria-hidden': 'true' }, icon('back')),
    ),
    body,
  )
}

function responsesBlock(op: Operation, api: OpenApiSpec): HTMLElement {
  const responses = op.responses ?? {}
  const wrap = el('div', { class: 'op__section' }, el('h4', { class: 'op__section-title' }, 'Responses'))
  for (const [status, res] of Object.entries(responses)) {
    const schema = jsonSchema(res.content)
    wrap.appendChild(
      el(
        'div',
        { class: 'response' },
        el(
          'div',
          { class: 'response__head' },
          el('span', { class: `status status--${statusTone(status)}` }, status),
          el('span', { class: 'response__desc' }, res.description ?? ''),
        ),
        schema ? el('div', { class: 'response__schema' }, renderSchema(schema, api)) : null,
      ),
    )
  }
  return wrap
}

function statusTone(status: string): 'ok' | 'warn' | 'err' {
  const code = Number(status)
  if (code >= 200 && code < 300) return 'ok'
  if (code >= 400 && code < 500) return 'warn'
  return 'err'
}

function methodChip(method: string): HTMLElement {
  return el('span', { class: `method method--${method}` }, method.toUpperCase())
}

function pathParts(path: string): HTMLElement {
  const wrap = el('code', { class: 'op__path' })
  for (const part of path.split(/(\{[^}]+\})/g)) {
    if (part === '') continue
    if (/^\{[^}]+\}$/.test(part)) wrap.appendChild(el('span', { class: 'op__path-param' }, part))
    else wrap.appendChild(document.createTextNode(part))
  }
  return wrap
}

function paramsTable(params: Parameter[]): HTMLElement {
  const hasDescription = params.some((param) => (param.description ?? '') !== '')
  const headRow = el('tr', {}, th('Name'), th('In'), th('Type'))
  if (hasDescription) headRow.appendChild(th('Description'))
  const rows = params.map((param) => {
    const row = el(
      'tr',
      {},
      el('td', {}, el('code', {}, param.name ?? ''), param.required ? el('span', { class: 'req' }, 'required') : null),
      el('td', {}, el('span', { class: 'param-in' }, param.in ?? '')),
      el('td', {}, el('code', { class: 'type' }, typeLabel(param.schema))),
    )
    if (hasDescription) row.appendChild(el('td', { class: 'muted' }, param.description ?? ''))
    return row
  })
  return el(
    'div',
    { class: 'op__section' },
    el('h4', { class: 'op__section-title' }, 'Parameters'),
    el(
      'div',
      { class: 'table-wrap' },
      el('table', { class: 'table' }, el('thead', {}, headRow), el('tbody', {}, ...rows)),
    ),
  )
}

function schemasSection(api: OpenApiSpec): HTMLElement {
  const schemas = api.components?.schemas ?? {}
  const list = el('div', { class: 'schema-list' })
  for (const [name, schema] of Object.entries(schemas)) {
    list.appendChild(
      el(
        'div',
        { class: 'schema-card', id: `schema-${name}` },
        el('h3', { class: 'schema-card__title' }, el('code', {}, name)),
        propsTable(schema),
      ),
    )
  }
  return el(
    'section',
    { class: 'docs__section', 'aria-label': 'Schemas' },
    el('h2', { class: 'docs__group-title' }, 'Schemas'),
    list,
  )
}
