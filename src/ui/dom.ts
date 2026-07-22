// Tiny type-safe DOM builders. All dynamic text passes through textContent,
// never innerHTML, so API/user data can never inject markup.

type Falsy = false | null | undefined
export type Child = Node | string | number | Falsy
type Handler = (event: Event) => void
type Attrs = Record<string, string | number | boolean | Handler | null | undefined>

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue
    if (key === 'class') {
      node.className = String(value)
    } else if (key === 'text') {
      node.textContent = String(value)
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value as EventListener)
    } else if (value === true) {
      node.setAttribute(key, '')
    } else {
      node.setAttribute(key, String(value))
    }
  }
  append(node, children)
  return node
}

export function append(parent: Node, children: Child[]): void {
  for (const child of children) {
    if (child == null || child === false) continue
    parent.appendChild(
      typeof child === 'string' || typeof child === 'number'
        ? document.createTextNode(String(child))
        : child,
    )
  }
}

export function clear(node: Element): void {
  node.replaceChildren()
}

// Parses a TRUSTED, static SVG string into an element. Only ever called with
// the hardcoded icon literals in icons.ts — never with dynamic or user data.
export function rawSvg(markup: string): SVGElement {
  const template = document.createElement('template')
  template.innerHTML = markup.trim()
  const svg = template.content.firstElementChild
  if (!(svg instanceof SVGElement)) {
    throw new Error('rawSvg expects an <svg> root element')
  }
  return svg
}
