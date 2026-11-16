import type * as Djot from "@djot/djot"
import type { Component, JSX } from "solid-js"
import type { SafeAttributes, UrlTransform } from "./sanitize.ts"

export type DjotTag = Djot.AstNode["tag"]

export type NodeOf<K extends DjotTag> = Extract<Djot.AstNode, { tag: K }>

/**
 * Options accepted by `@djot/djot`'s `parse` function.
 *
 * Kept structural so we do not depend on internal package paths.
 */
export type DjotParseOptions = {
  sourcePositions?: boolean
  warn?: (warning: {
    message: string
    offset?: number
    sourceLoc?: { line: number; col: number; offset: number }
    render(): string
  }) => void
}

export type DjotOptions = {
  /** Do not render `raw_block` / `raw_inline` nodes at all. Defaults to false. */
  skipHtml?: boolean
  /** Allow a filtered subset of inline styles from Djot attributes. Defaults to false. */
  allowStyles?: boolean
  /** Extra protocols to allow in URLs, in addition to the safe defaults. */
  allowedProtocols?: readonly string[]
  /** Customize URL handling. Results are still checked against the protocol allowlist. */
  urlTransform?: UrlTransform
}

export type ResolvedOptions = DjotOptions & {
  skipHtml: boolean
  allowStyles: boolean
}

export type FootnoteEntry = {
  label: string
  /** 1-based number in order of first reference. */
  number: number
  /** DOM id of the footnote definition. */
  id: string
  /** DOM id of the first reference to this footnote. */
  backlinkId: string
}

export type FootnoteReferenceInfo = {
  label: string
  number: number
  /** Unique DOM id for this particular reference. */
  id: string
  /** DOM id of the footnote definition. */
  targetId: string
}

export type FootnoteIndex = {
  /** Footnote labels in order of first reference. */
  order: string[]
  byLabel: Record<string, FootnoteEntry>
  references: WeakMap<Djot.FootnoteReference, FootnoteReferenceInfo>
}

/**
 * Props that every renderer receives.
 *
 * `attributes` is already filtered by `sanitizeAttributes`, so it is safe to
 * spread directly onto an element. `children` is the rendered AST children.
 */
export type BaseComponentProps<N extends Djot.AstNode> = {
  node: N
  children?: JSX.Element
  doc: Djot.Doc
  options: ResolvedOptions
  footnoteIndex: FootnoteIndex
  attributes: SafeAttributes
  renderNode: (node: Djot.AstNode) => JSX.Element
  renderChildren: (children?: readonly Djot.AstNode[]) => JSX.Element
}

type ExtraProps = {
  heading: { level: number }
  link: { href?: string }
  image: { src?: string; alt: string }
  url: { href?: string }
  email: { href?: string }
  code_block: { lang?: string }
  ordered_list: { start?: number; listType?: "1" | "a" | "A" | "i" | "I" }
  cell: { align?: "left" | "right" | "center" }
  list_item: { tight?: boolean }
  task_list_item: { checked: boolean; tight?: boolean }
  footnote_reference: { footnote?: FootnoteReferenceInfo }
  footnote: { footnote?: FootnoteEntry }
}

/**
 * Props for the renderer of a specific Djot AST tag.
 *
 * In addition to `node`, renderers get convenient resolved values such as
 * `href` for links, `src`/`alt` for images, `level` for headings, and so on.
 */
export type ComponentProps<K extends DjotTag> = BaseComponentProps<NodeOf<K>> &
  (K extends keyof ExtraProps ? ExtraProps[K] : {})

/**
 * Mapping of Djot AST tags to Solid components.
 *
 * Every key is optional when passed to `<Djot components={...} />`; missing
 * entries fall back to the safe default renderer.
 */
export type Components = {
  [K in DjotTag]?: Component<ComponentProps<K>>
}

export type DefaultComponents = {
  [K in DjotTag]: Component<ComponentProps<K>>
}

export type DjotProps = DjotOptions & {
  /** Djot source. This is the react-markdown style API. Multiple strings are concatenated. */
  children?: string | readonly string[]
  /** Alias for `children`, kept for compatibility with older versions. */
  text?: string
  /** Override any default renderer. */
  components?: Components
  /** Deprecated alias for `components`. */
  renderers?: Components
  /** Options forwarded to `parse`. */
  parseOptions?: DjotParseOptions
  /**
   * Prefix for generated DOM ids (footnotes and their backlinks). Defaults to
   * a prefix unique to each `<Djot>` instance so several documents on one
   * page do not clash.
   */
  idPrefix?: string
}

/** @deprecated Use `Components`. */
export type Renderers = Components
/** @deprecated Use `Components`. */
export type RendererOverrides = Components
/** @deprecated Use `ComponentProps`. */
export type RendererProps<N extends Djot.AstNode> = BaseComponentProps<N>
