import type * as Djot from "@djot/djot"

/**
 * A plain object of attributes that are safe to spread onto a DOM element.
 */
export type SafeAttributes = Record<string, string | number | boolean | undefined>

/**
 * Called for every URL-valued attribute (`href`, `src`, `cite`, ...).
 * Return `null` or `undefined` to remove the attribute.
 *
 * The returned value is still checked against the protocol allowlist. To allow
 * an additional protocol, pass it in `allowedProtocols`.
 */
export type UrlTransform = (
  url: string,
  key: string,
  node: Djot.AstNode,
  options?: SanitizeOptions
) => string | null | undefined

export type SanitizeOptions = {
  /** Allow `style` attributes after filtering dangerous CSS. Defaults to false. */
  allowStyles?: boolean
  /** Extra protocols to allow in addition to the safe defaults. */
  allowedProtocols?: readonly string[]
  /** Custom URL transform. The result is still protocol-checked. */
  urlTransform?: UrlTransform
}

/**
 * Protocols that are safe for links and media by default.
 *
 * `javascript:`, `vbscript:`, `data:`, `blob:`, `file:` and friends are
 * deliberately absent.
 */
export const DEFAULT_ALLOWED_PROTOCOLS = [
  "http",
  "https",
  "mailto",
  "tel",
  "sms",
  "ftp",
  "ftps",
  "irc",
  "ircs",
  "xmpp",
  "matrix",
  "magnet",
  "news",
  "nntp",
  "gopher",
  "webcal",
  "geo",
  "bitcoin",
  "ipfs",
  "ipns",
  "ethereum",
  "git",
  "ssh",
  "svn",
  "callto",
  "fax",
  "modem"
] as const

const DEFAULT_PROTOCOL_SET = new Set<string>(DEFAULT_ALLOWED_PROTOCOLS)

// Whitespace, C0/C1 controls and backslashes are removed before looking for a
// scheme. Browsers ignore whitespace/control characters inside URLs and treat
// backslashes like slashes in special URLs, so `java\nscript:` must be caught.
const URL_NOISE = /[\s\u0000-\u001f\u007f-\u009f\\]/g

/**
 * Returns true when a URL has no scheme or a scheme in the allowlist.
 *
 * Relative URLs, fragments and protocol-relative URLs are allowed.
 */
export function isSafeUrl(url: string, allowedProtocols?: readonly string[]): boolean {
  const cleaned = url.replace(URL_NOISE, "")
  if (!cleaned) return false

  // Protocol-relative URLs cannot inject a `javascript:` scheme.
  if (cleaned.startsWith("//")) return true

  const match = /^([a-z][a-z0-9+.-]*):/i.exec(cleaned)
  if (!match) return true

  const scheme = match[1].toLowerCase()
  if (DEFAULT_PROTOCOL_SET.has(scheme)) return true
  return !!allowedProtocols?.some(protocol => protocol.toLowerCase().replace(/:$/, "") === scheme)
}

/**
 * The default URL transform used by the renderer.
 */
export const defaultUrlTransform: UrlTransform = (url, _key, _node, options) =>
  isSafeUrl(url, options?.allowedProtocols) ? url : ""

function cleanText(value: string): string {
  return value.replace(/\u0000/g, "").slice(0, 10_000)
}

function cleanUrlValue(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, "")
    .trim()
    .slice(0, 10_000)
}

type AttributeRule =
  | "text"
  | "url"
  | "integer"
  | "boolean"
  | "token"
  | "lang"
  | "dir"
  | "target"
  | "rel"
  | "referrerpolicy"
  | "datetime"
  | "idlist"
  | "fragment"
  | "dimension"
  | "mime"
  | "srcset"
  | "scope"
  | "loading"
  | "decoding"
  | "crossorigin"
  | "translate"
  | "spellcheck"
  | "draggable"
  | "enterkeyhint"
  | "inputmode"

const GLOBAL_ATTRIBUTES: Record<string, AttributeRule> = {
  class: "text",
  id: "text",
  title: "text",
  lang: "lang",
  dir: "dir",
  role: "token",
  hidden: "boolean",
  tabindex: "integer",
  translate: "translate",
  spellcheck: "spellcheck",
  draggable: "draggable",
  inert: "boolean"
}

const TAG_ATTRIBUTES: Record<string, Record<string, AttributeRule>> = {
  a: {
    href: "url",
    target: "target",
    rel: "rel",
    download: "text",
    hreflang: "lang",
    type: "mime",
    referrerpolicy: "referrerpolicy",
    name: "text"
  },
  img: {
    src: "url",
    alt: "text",
    width: "dimension",
    height: "dimension",
    loading: "loading",
    decoding: "decoding",
    crossorigin: "crossorigin",
    referrerpolicy: "referrerpolicy",
    sizes: "text",
    srcset: "srcset",
    usemap: "fragment",
    ismap: "boolean"
  },
  blockquote: { cite: "url" },
  q: { cite: "url" },
  del: { cite: "url", datetime: "datetime" },
  ins: { cite: "url", datetime: "datetime" },
  time: { datetime: "datetime" },
  ol: { start: "integer", reversed: "boolean", type: "token" },
  li: { value: "integer" },
  td: {
    colspan: "integer",
    rowspan: "integer",
    headers: "idlist",
    scope: "scope",
    abbr: "text"
  },
  th: {
    colspan: "integer",
    rowspan: "integer",
    headers: "idlist",
    scope: "scope",
    abbr: "text"
  },
  col: { span: "integer", width: "dimension" },
  colgroup: { span: "integer" }
}

const SAFE_CSS_PROPERTIES = new Set([
  "align-items",
  "align-self",
  "border",
  "border-bottom",
  "border-collapse",
  "border-color",
  "border-left",
  "border-radius",
  "border-right",
  "border-spacing",
  "border-style",
  "border-top",
  "border-width",
  "box-sizing",
  "caption-side",
  "clear",
  "color",
  "column-gap",
  "display",
  "flex",
  "flex-direction",
  "flex-wrap",
  "float",
  "font-family",
  "font-size",
  "font-style",
  "font-variant",
  "font-weight",
  "gap",
  "height",
  "hyphens",
  "justify-content",
  "letter-spacing",
  "line-height",
  "list-style-position",
  "list-style-type",
  "margin",
  "margin-bottom",
  "margin-left",
  "margin-right",
  "margin-top",
  "max-height",
  "max-width",
  "min-height",
  "min-width",
  "opacity",
  "overflow",
  "overflow-wrap",
  "overflow-x",
  "overflow-y",
  "padding",
  "padding-bottom",
  "padding-left",
  "padding-right",
  "padding-top",
  "row-gap",
  "table-layout",
  "text-align",
  "text-decoration",
  "text-decoration-color",
  "text-indent",
  "text-shadow",
  "text-transform",
  "vertical-align",
  "white-space",
  "width",
  "word-break",
  "word-spacing"
])

// `url(`, CSS escapes, and other constructs that can be used to fetch or
// execute something are rejected. No allowed property needs a URL value.
const DANGEROUS_CSS_VALUE =
  /(?:url\s*\(|expression\s*\(|javascript:|vbscript:|@import|behavior\s*:|-moz-binding|binding\s*:|[\\<>])/i

function sanitizeStyle(value: string): string | undefined {
  const declarations: string[] = []

  for (const declaration of value.split(";")) {
    const separator = declaration.indexOf(":")
    if (separator === -1) continue

    const property = declaration.slice(0, separator).trim().toLowerCase()
    const cssValue = declaration.slice(separator + 1).trim()

    if (!SAFE_CSS_PROPERTIES.has(property)) continue
    if (!cssValue || DANGEROUS_CSS_VALUE.test(cssValue)) continue

    declarations.push(`${property}: ${cssValue}`)
  }

  return declarations.length > 0 ? declarations.join("; ") : undefined
}

/**
 * Apply the configured URL transform and protocol allowlist to one URL.
 *
 * Returns `undefined` when the URL should be removed.
 */
export function sanitizeUrlValue(
  url: string,
  key: string,
  node: Djot.AstNode,
  options: SanitizeOptions = {}
): string | undefined {
  const transform = options.urlTransform ?? defaultUrlTransform
  const transformed = transform(url, key, node, options)

  if (typeof transformed !== "string") return undefined

  const value = cleanUrlValue(transformed)
  if (!value) return undefined
  if (!isSafeUrl(value, options.allowedProtocols)) return undefined

  return value
}

function sanitizeSrcset(
  value: string,
  node: Djot.AstNode,
  options: SanitizeOptions
): string | undefined {
  const candidates: string[] = []

  for (const candidate of value.split(",")) {
    const parts = candidate.trim().split(/\s+/)
    if (parts.length === 0 || !parts[0]) continue

    const url = sanitizeUrlValue(parts[0], "src", node, options)
    if (!url) continue

    const descriptor = parts.slice(1).join(" ")
    // Only density (2x) and width (640w) descriptors are valid in srcset.
    if (descriptor && !/^\d+(?:\.\d+)?[wx]$/.test(descriptor)) continue

    candidates.push(descriptor ? `${url} ${descriptor}` : url)
  }

  return candidates.length > 0 ? candidates.join(", ") : undefined
}

const REFERRER_POLICIES = new Set([
  "no-referrer",
  "no-referrer-when-downgrade",
  "origin",
  "origin-when-cross-origin",
  "same-origin",
  "strict-origin",
  "strict-origin-when-cross-origin",
  "unsafe-url"
])

function parseAttributeValue(
  rule: AttributeRule,
  value: string,
  key: string,
  node: Djot.AstNode,
  options: SanitizeOptions
): SafeAttributes[string] {
  switch (rule) {
    case "url":
      return sanitizeUrlValue(value, key, node, options)

    case "srcset":
      return sanitizeSrcset(value, node, options)

    case "integer": {
      if (!/^-?\d{1,9}$/.test(value.trim())) return undefined
      const number = Number(value)
      return Number.isSafeInteger(number) ? number : undefined
    }

    case "boolean": {
      const normalized = value.trim().toLowerCase()
      if (normalized === "" || normalized === "true" || normalized === key) return true
      if (normalized === "false") return false
      return undefined
    }

    case "dimension": {
      return /^\d{1,6}(?:\.\d{1,6})?(?:%|px|em|rem|vh|vw)?$/.test(value.trim())
        ? value.trim()
        : undefined
    }

    case "lang":
      return /^[A-Za-z0-9-]{1,64}$/.test(value.trim()) ? value.trim() : undefined

    case "dir": {
      const normalized = value.trim().toLowerCase()
      return normalized === "ltr" || normalized === "rtl" || normalized === "auto"
        ? normalized
        : undefined
    }

    case "target": {
      const target = value.trim()
      const normalized = target.toLowerCase()
      if (
        normalized === "_blank" ||
        normalized === "_self" ||
        normalized === "_parent" ||
        normalized === "_top"
      ) {
        return normalized
      }
      return /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(target) ? target : undefined
    }

    case "rel": {
      // `opener` is deliberately dropped: combined with target=_blank it lets
      // the opened page control this window.
      const tokens = value
        .toLowerCase()
        .split(/\s+/)
        .filter(token => /^[a-z][a-z0-9-]*$/.test(token) && token !== "opener")
      return tokens.length > 0 ? tokens.join(" ") : undefined
    }

    case "referrerpolicy": {
      const normalized = value.trim().toLowerCase()
      return REFERRER_POLICIES.has(normalized) ? normalized : undefined
    }

    case "datetime":
      return /^[0-9A-Za-z:+\-. ]{1,64}$/.test(value.trim()) ? value.trim() : undefined

    case "idlist": {
      const ids = value
        .trim()
        .split(/\s+/)
        .filter(id => /^[A-Za-z0-9_.:-]{1,256}$/.test(id))
      return ids.length > 0 ? ids.join(" ") : undefined
    }

    case "fragment":
      return /^#[A-Za-z0-9_.:-]{1,256}$/.test(value.trim()) ? value.trim() : undefined

    case "mime":
      return /^[A-Za-z0-9.+-]{1,64}\/[A-Za-z0-9.+-]{1,64}$/.test(value.trim())
        ? value.trim()
        : undefined

    case "scope": {
      const normalized = value.trim().toLowerCase()
      return normalized === "row" ||
        normalized === "col" ||
        normalized === "rowgroup" ||
        normalized === "colgroup"
        ? normalized
        : undefined
    }

    case "loading": {
      const normalized = value.trim().toLowerCase()
      return normalized === "eager" || normalized === "lazy" ? normalized : undefined
    }

    case "decoding": {
      const normalized = value.trim().toLowerCase()
      return normalized === "sync" || normalized === "async" || normalized === "auto"
        ? normalized
        : undefined
    }

    case "crossorigin": {
      const normalized = value.trim().toLowerCase()
      return normalized === "anonymous" || normalized === "use-credentials" ? normalized : undefined
    }

    case "translate": {
      const normalized = value.trim().toLowerCase()
      return normalized === "yes" || normalized === "no" ? normalized : undefined
    }

    case "spellcheck":
    case "draggable": {
      const normalized = value.trim().toLowerCase()
      return normalized === "true" || normalized === "false" ? normalized : undefined
    }

    case "enterkeyhint": {
      const normalized = value.trim().toLowerCase()
      return ["enter", "done", "go", "next", "previous", "search", "send"].includes(normalized)
        ? normalized
        : undefined
    }

    case "inputmode": {
      const normalized = value.trim().toLowerCase()
      return ["none", "text", "tel", "url", "email", "numeric", "decimal", "search"].includes(
        normalized
      )
        ? normalized
        : undefined
    }

    case "token": {
      return /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(value.trim()) ? value.trim() : undefined
    }

    case "text":
    default:
      return cleanText(value)
  }
}

/**
 * Turn the attributes stored on a Djot AST node into a strictly filtered object
 * that can be spread onto an element.
 *
 * Only a small allowlist of attributes is kept. Event handlers, `innerHTML`,
 * `ref`, `srcdoc`, `formaction`, unknown attributes and dangerous URL schemes
 * are always removed. Raw `style` attributes are removed unless `allowStyles`
 * is enabled, in which case only a safe subset of CSS is kept.
 */
export function sanitizeAttributes(
  node: Djot.HasAttributes,
  tagName: string,
  options: SanitizeOptions = {},
  inheritedAttributes?: Djot.Attributes
): SafeAttributes {
  const tag = tagName.toLowerCase()
  const tagRules = Object.prototype.hasOwnProperty.call(TAG_ATTRIBUTES, tag)
    ? TAG_ATTRIBUTES[tag]
    : undefined
  const rules = { ...GLOBAL_ATTRIBUTES, ...(tagRules ?? {}) }
  const raw = {
    ...(inheritedAttributes ?? {}),
    ...(node.autoAttributes ?? {}),
    ...(node.attributes ?? {})
  }
  // Null prototype prevents an attribute named `__proto__` from changing the
  // prototype of this object.
  const attributes: SafeAttributes = Object.create(null)

  for (const [rawKey, rawValue] of Object.entries(raw)) {
    const key = rawKey.toLowerCase()

    if (key === "style") {
      if (!options.allowStyles) continue
      const style = sanitizeStyle(String(rawValue))
      if (style) attributes.style = style
      continue
    }

    // data-* and aria-* are inert and useful for hooks and accessibility.
    if (key.startsWith("data-") || key.startsWith("aria-")) {
      if (/^(?:data|aria)-[a-z0-9_.:-]{1,256}$/.test(key)) {
        attributes[key] = cleanText(String(rawValue))
      }
      continue
    }

    // Own-property lookup prevents inherited names such as `toString`,
    // `constructor` or `__proto__` from bypassing the allowlist.
    if (!Object.prototype.hasOwnProperty.call(rules, key)) continue
    const rule = rules[key]

    const value = parseAttributeValue(rule, String(rawValue), key, node as Djot.AstNode, options)
    if (value !== undefined) attributes[key] = value
  }

  // Reverse tabnabbing protection for links that open a new window.
  if (tag === "a" && attributes.target === "_blank") {
    const rel = typeof attributes.rel === "string" ? attributes.rel.split(/\s+/) : []
    if (!rel.includes("noopener")) rel.push("noopener")
    if (!rel.includes("noreferrer")) rel.push("noreferrer")
    attributes.rel = rel.filter(Boolean).join(" ")
  }

  return attributes
}
