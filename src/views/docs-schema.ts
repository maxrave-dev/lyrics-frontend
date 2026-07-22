import { el } from '../ui/dom'

// OpenAPI-driven rendering helpers for the Docs view. Everything is derived
// from the spec at runtime; nothing here hardcodes endpoint or schema details.

export interface OpenApiSpec {
  info?: { title?: string; version?: string }
  servers?: Array<{ url?: string; description?: string }>
  paths: Record<string, Record<string, Operation>>
  components?: { schemas?: Record<string, Schema> }
}

export interface Operation {
  tags?: string[]
  summary?: string
  description?: string
  operationId?: string
  parameters?: Parameter[]
  requestBody?: { required?: boolean; content?: Record<string, MediaType> }
  responses?: Record<string, { description?: string; content?: Record<string, MediaType> }>
}

interface MediaType {
  schema?: Schema
}

export interface Parameter {
  name?: string
  in?: string
  required?: boolean
  description?: string
  schema?: Schema
}

export interface Schema {
  $ref?: string
  type?: string
  format?: string
  items?: Schema
  properties?: Record<string, Schema>
  required?: string[]
}

export function refName(ref: string): string {
  return ref.split('/').pop() ?? ref
}

export function typeLabel(schema?: Schema): string {
  if (!schema) return 'any'
  if (schema.$ref) return refName(schema.$ref)
  if (schema.type === 'array') return `${typeLabel(schema.items)}[]`
  if (schema.format) return `${schema.type} (${schema.format})`
  return schema.type ?? 'object'
}

export function jsonSchema(content?: Record<string, MediaType>): Schema | undefined {
  if (!content) return undefined
  return content['application/json']?.schema ?? Object.values(content)[0]?.schema
}

function resolveRef(schema: Schema, api: OpenApiSpec): { name?: string; schema: Schema } {
  if (schema.$ref) {
    const name = refName(schema.$ref)
    const target = api.components?.schemas?.[name]
    if (target) return { name, schema: target }
  }
  return { schema }
}

export function renderSchema(schema: Schema, api: OpenApiSpec): HTMLElement {
  if (schema.type === 'array') {
    const items = schema.items
    const resolved = items ? resolveRef(items, api) : undefined
    return el(
      'div',
      { class: 'schema' },
      el(
        'p',
        { class: 'schema__note' },
        'Array of ',
        resolved?.name
          ? schemaRef(resolved.name)
          : el('code', { class: 'type' }, items ? typeLabel(items) : 'items'),
      ),
      resolved ? propsTable(resolved.schema) : null,
    )
  }
  const resolved = resolveRef(schema, api)
  return propsTable(resolved.schema)
}

export function propsTable(schema: Schema): HTMLElement {
  const props = schema.properties
  if (!props) return el('p', { class: 'schema__note' }, typeLabel(schema))
  const requiredSet = new Set(schema.required ?? [])
  const rows = Object.entries(props).map(([name, prop]) =>
    el(
      'tr',
      {},
      el('td', {}, el('code', {}, name), requiredSet.has(name) ? el('span', { class: 'req' }, 'required') : null),
      el('td', {}, typeCell(prop)),
    ),
  )
  return el(
    'div',
    { class: 'table-wrap' },
    el(
      'table',
      { class: 'table table--schema' },
      el('thead', {}, el('tr', {}, th('Field'), th('Type'))),
      el('tbody', {}, ...rows),
    ),
  )
}

function typeCell(schema: Schema): HTMLElement {
  if (schema.$ref) return schemaRef(refName(schema.$ref))
  if (schema.type === 'array' && schema.items?.$ref) {
    return el(
      'span',
      { class: 'type-cell' },
      schemaRef(refName(schema.items.$ref)),
      el('span', { class: 'type' }, '[]'),
    )
  }
  return el('code', { class: 'type' }, typeLabel(schema))
}

function schemaRef(name: string): HTMLElement {
  return el('button', { class: 'type type--ref', type: 'button', onClick: () => scrollToSchema(name) }, name)
}

function scrollToSchema(name: string): void {
  const target = document.getElementById(`schema-${name}`)
  if (!target) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  target.classList.add('schema-card--flash')
  window.setTimeout(() => target.classList.remove('schema-card--flash'), 1200)
}

export function th(text: string): HTMLElement {
  return el('th', {}, text)
}
