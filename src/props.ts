import type * as Djot from "@djot/djot"
import type {
  FootnoteEntry,
  FootnoteIndex,
  FootnoteReferenceInfo,
  ResolvedOptions
} from "./types.ts"
import { sanitizeUrlValue } from "./sanitize.ts"

function referenceFor(doc: Djot.Doc, label: string): Djot.Reference | undefined {
  const reference = doc.references[label]
  if (reference && reference.tag === "reference" && reference.label === label) return reference

  const autoReference = doc.autoReferences[label]
  if (autoReference && autoReference.tag === "reference" && autoReference.label === label) {
    return autoReference
  }

  return undefined
}

/**
 * Look up a footnote definition without being fooled by inherited object
 * properties such as `toString` or by the parser's `__proto__` handling.
 */
export function footnoteFor(doc: Djot.Doc, label: string): Djot.Footnote | undefined {
  const footnote = doc.footnotes[label]
  return footnote && footnote.tag === "footnote" && footnote.label === label ? footnote : undefined
}

function resolveDestination(doc: Djot.Doc, node: Djot.Link | Djot.Image): string | undefined {
  if (node.destination) return node.destination
  if (!node.reference) return undefined

  return referenceFor(doc, node.reference)?.destination
}

/**
 * Attributes declared on a reference definition apply to links and images
 * that use that reference. Node-level attributes override them.
 */
export function referenceAttributes(
  node: Djot.AstNode,
  doc: Djot.Doc
): Djot.Attributes | undefined {
  if ((node.tag === "link" || node.tag === "image") && node.reference) {
    return referenceFor(doc, node.reference)?.attributes
  }

  return undefined
}

/**
 * The typographic character represented by a `smart_punctuation` node. The
 * node's `text` field contains the source spelling (`--`, `...`), not the
 * rendered character.
 */
export function smartPunctuationText(type: Djot.SmartPunctuationType): string {
  switch (type) {
    case "left_single_quote":
      return "\u2018"
    case "right_single_quote":
      return "\u2019"
    case "left_double_quote":
      return "\u201C"
    case "right_double_quote":
      return "\u201D"
    case "ellipses":
      return "\u2026"
    case "em_dash":
      return "\u2014"
    case "en_dash":
      return "\u2013"
    default:
      return ""
  }
}

/**
 * Flatten inline nodes to plain text. Used for image alt text.
 */
export function inlineText(nodes?: readonly Djot.Inline[]): string {
  if (!nodes) return ""

  let result = ""

  for (const node of nodes) {
    switch (node.tag) {
      case "str":
      case "verbatim":
      case "raw_inline":
      case "inline_math":
      case "display_math":
      case "url":
      case "email":
      case "footnote_reference":
        result += node.text
        break

      case "smart_punctuation":
        result += smartPunctuationText(node.type)
        break

      case "symb":
        result += `:${node.alias}:`
        break

      case "soft_break":
      case "hard_break":
        result += " "
        break

      case "non_breaking_space":
        result += "\u00A0"
        break

      case "emph":
      case "strong":
      case "link":
      case "image":
      case "span":
      case "mark":
      case "superscript":
      case "subscript":
      case "insert":
      case "delete":
      case "double_quoted":
      case "single_quoted":
        result += inlineText(node.children)
        break

      default:
        break
    }
  }

  return result
}

export function orderedListType(
  style: Djot.OrderedListStyle
): "1" | "a" | "A" | "i" | "I" | undefined {
  // Styles are one of "1.", "1)", "(1)", "a.", "a)", "(a)", and so on.
  const marker = style.replace(/^\(/, "").replace(/[.)]$/, "")

  if (marker === "1") return "1"
  if (marker === "a") return "a"
  if (marker === "A") return "A"
  if (marker === "i") return "i"
  if (marker === "I") return "I"
  return undefined
}

/**
 * The HTML element that best represents an AST node. This is used to choose
 * the attribute allowlist and to compute the default `attributes` prop.
 */
export function elementTag(node: Djot.AstNode): string {
  switch (node.tag) {
    case "doc":
      return "div"
    case "para":
      return "p"
    case "heading":
      return `h${Math.min(6, Math.max(1, node.level))}`
    case "thematic_break":
      return "hr"
    case "section":
      return "section"
    case "div":
      return "div"
    case "code_block":
    case "raw_block":
      return "pre"
    case "block_quote":
      return "blockquote"
    case "ordered_list":
      return "ol"
    case "bullet_list":
    case "task_list":
      return "ul"
    case "definition_list":
      return "dl"
    case "table":
      return "table"
    case "verbatim":
      return "code"
    case "raw_inline":
    case "inline_math":
    case "smart_punctuation":
    case "symb":
    case "soft_break":
    case "hard_break":
    case "non_breaking_space":
    case "str":
    case "span":
      return "span"
    case "display_math":
      return "span"
    case "url":
    case "email":
    case "link":
      return "a"
    case "image":
      return "img"
    case "footnote_reference":
      return "sup"
    case "emph":
      return "em"
    case "strong":
      return "strong"
    case "mark":
      return "mark"
    case "superscript":
      return "sup"
    case "subscript":
      return "sub"
    case "insert":
      return "ins"
    case "delete":
      return "del"
    case "double_quoted":
    case "single_quoted":
      return "q"
    case "list_item":
    case "task_list_item":
      return "li"
    case "definition_list_item":
      return "div"
    case "term":
      return "dt"
    case "definition":
      return "dd"
    case "row":
      return "tr"
    case "cell":
      return node.head ? "th" : "td"
    case "caption":
      return "caption"
    case "footnote":
      return "div"
    case "reference":
      return "span"
    default:
      return "span"
  }
}

/**
 * Build the footnote index used for numbered references and backlinks.
 *
 * `idPrefix` is prepended to every generated DOM id.
 */
export function buildFootnoteIndex(doc: Djot.Doc, idPrefix = "djot-"): FootnoteIndex {
  const order: string[] = []
  const byLabel: Record<string, FootnoteEntry> = Object.create(null)
  const references = new WeakMap<Djot.FootnoteReference, FootnoteReferenceInfo>()
  const referenceCounts: Record<string, number> = Object.create(null)

  const visit = (node: Djot.AstNode) => {
    if (node.tag === "footnote_reference") {
      const label = node.text
      const definition = footnoteFor(doc, label)
      if (!definition) return

      let entry = byLabel[label]
      if (!entry) {
        const number = order.length + 1
        entry = {
          label,
          number,
          id: `${idPrefix}fn-${number}`,
          backlinkId: `${idPrefix}fnref-${number}`
        }
        byLabel[label] = entry
        order.push(label)
      }

      const count = (referenceCounts[label] ?? 0) + 1
      referenceCounts[label] = count

      references.set(node, {
        label,
        number: entry.number,
        id: count === 1 ? entry.backlinkId : `${entry.backlinkId}-${count}`,
        targetId: entry.id
      })

      return
    }

    const children = (node as Djot.AstNode & { children?: Djot.AstNode[] }).children
    if (Array.isArray(children)) {
      for (const child of children) visit(child)
    }
  }

  for (const child of doc.children) visit(child)

  // Footnotes can reference other footnotes. Walk definitions that are
  // actually reachable from the document, but ignore unused definitions.
  const expanded = new Set<string>()
  for (let index = 0; index < order.length; index++) {
    const label = order[index]
    if (expanded.has(label)) continue
    expanded.add(label)

    const footnote = footnoteFor(doc, label)
    if (!footnote) continue

    for (const child of footnote.children) visit(child)
  }

  return { order, byLabel, references }
}

type ExtraProps = {
  level?: number
  href?: string
  src?: string
  alt?: string
  lang?: string
  start?: number
  listType?: "1" | "a" | "A" | "i" | "I"
  align?: "left" | "right" | "center"
  checked?: boolean
  footnote?: FootnoteEntry | FootnoteReferenceInfo
}

/**
 * Values derived from a node that renderers get in addition to `node`.
 */
export function getExtraProps(
  node: Djot.AstNode,
  doc: Djot.Doc,
  footnoteIndex: FootnoteIndex,
  options: ResolvedOptions
): ExtraProps {
  switch (node.tag) {
    case "heading":
      return { level: Math.min(6, Math.max(1, node.level)) }

    case "link": {
      const destination = resolveDestination(doc, node)
      return {
        href: destination ? sanitizeUrlValue(destination, "href", node, options) : undefined
      }
    }

    case "image": {
      const destination = resolveDestination(doc, node)
      return {
        src: destination ? sanitizeUrlValue(destination, "src", node, options) : undefined,
        alt: inlineText(node.children)
      }
    }

    case "url":
      return { href: sanitizeUrlValue(node.text, "href", node, options) }

    case "email":
      return { href: sanitizeUrlValue(`mailto:${node.text}`, "href", node, options) }

    case "code_block":
      return { lang: node.lang }

    case "ordered_list":
      return {
        start: node.start,
        listType: orderedListType(node.style)
      }

    case "cell":
      return { align: node.align === "default" ? undefined : node.align }

    case "task_list_item":
      return { checked: node.checkbox === "checked" }

    case "footnote_reference":
      return { footnote: footnoteIndex.references.get(node) }

    case "footnote":
      return { footnote: footnoteIndex.byLabel[node.label] }

    default:
      return {}
  }
}

export function mergeClass(existing: unknown, className: string): string {
  return typeof existing === "string" && existing.length > 0
    ? `${existing} ${className}`
    : className
}
