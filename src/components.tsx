import { For } from "solid-js"
import { Dynamic } from "solid-js/web"
import type { JSX } from "solid-js"
import type * as Djot from "@djot/djot"
import type { ComponentProps, DefaultComponents } from "./types.ts"
import type { SafeAttributes } from "./sanitize.ts"
import { footnoteFor, mergeClass, smartPunctuationText } from "./props.ts"

function withOptionalSpan(attributes: SafeAttributes, content: JSX.Element): JSX.Element {
  return Object.keys(attributes).length > 0 ? <span {...attributes}>{content}</span> : content
}

const ORDERED_LIST_TYPES = ["1", "a", "A", "i", "I"] as const

function orderedListTypeAttribute(
  value: SafeAttributes[string]
): (typeof ORDERED_LIST_TYPES)[number] | undefined {
  return ORDERED_LIST_TYPES.find(type => type === value)
}

function hasAttributes(node: Djot.HasAttributes): boolean {
  return (
    Object.keys(node.attributes ?? {}).length > 0 ||
    Object.keys(node.autoAttributes ?? {}).length > 0
  )
}

function TightContent(props: {
  blocks: readonly Djot.Block[]
  renderNode: (node: Djot.AstNode) => JSX.Element
  renderChildren: (children?: readonly Djot.AstNode[]) => JSX.Element
}): JSX.Element {
  return (
    <For each={props.blocks}>
      {child =>
        child.tag === "para" && !hasAttributes(child)
          ? props.renderChildren(child.children)
          : props.renderNode(child)
      }
    </For>
  )
}

/**
 * The safe default renderer for every Djot AST tag.
 *
 * Text is always inserted through Solid's normal JSX text nodes, raw Djot
 * content is rendered as text, and all attributes have already been filtered
 * by `sanitizeAttributes`.
 */
export const defaultComponents: DefaultComponents = {
  doc: props => (
    <div {...props.attributes} class={mergeClass(props.attributes.class, "djot")}>
      {props.children}
      {props.footnoteIndex.order.length > 0 ? (
        <section class="djot-footnotes" role={"doc-endnotes" as any} aria-label="Footnotes">
          <hr />
          <ol>
            <For each={props.footnoteIndex.order}>
              {label => {
                const footnote = footnoteFor(props.node, label)
                return footnote ? (
                  <li class="djot-footnote-item">{props.renderNode(footnote)}</li>
                ) : null
              }}
            </For>
          </ol>
        </section>
      ) : null}
    </div>
  ),

  para: props => <p {...props.attributes}>{props.children}</p>,

  heading: props => {
    const level = Math.min(6, Math.max(1, props.level ?? 1))
    const tag = `h${level}` as keyof JSX.IntrinsicElements
    return (
      <Dynamic component={tag} {...props.attributes}>
        {props.children}
      </Dynamic>
    )
  },

  thematic_break: props => <hr {...props.attributes} />,

  section: props => <section {...props.attributes}>{props.children}</section>,

  div: props => <div {...props.attributes}>{props.children}</div>,

  code_block: props => {
    const lang = props.lang
    const languageClass = lang && /^[A-Za-z0-9_.+-]+$/.test(lang) ? `language-${lang}` : undefined

    return (
      <pre {...props.attributes}>
        <code class={languageClass} data-lang={lang || undefined}>
          {props.node.text}
        </code>
      </pre>
    )
  },

  raw_block: props =>
    props.options.skipHtml ? null : (
      <pre {...props.attributes} data-format={props.node.format}>
        {props.node.text}
      </pre>
    ),

  block_quote: props => <blockquote {...props.attributes}>{props.children}</blockquote>,

  ordered_list: props => (
    <ol
      {...props.attributes}
      start={props.start}
      type={orderedListTypeAttribute(props.attributes.type) ?? props.listType}
      data-style={props.node.style}
    >
      {props.children}
    </ol>
  ),

  bullet_list: props => (
    <ul {...props.attributes} data-style={props.node.style}>
      {props.children}
    </ul>
  ),

  task_list: props => (
    <ul {...props.attributes} class={mergeClass(props.attributes.class, "task-list")}>
      {props.children}
    </ul>
  ),

  definition_list: props => <dl {...props.attributes}>{props.children}</dl>,

  table: props => {
    const [caption, ...rows] = props.node.children
    const headRows = rows.filter(row => row.head)
    const bodyRows = rows.filter(row => !row.head)

    return (
      <table {...props.attributes}>
        {caption && caption.children.length > 0 ? props.renderNode(caption) : null}
        {headRows.length > 0 ? (
          <thead>
            <For each={headRows}>{row => props.renderNode(row)}</For>
          </thead>
        ) : null}
        {bodyRows.length > 0 ? (
          <tbody>
            <For each={bodyRows}>{row => props.renderNode(row)}</For>
          </tbody>
        ) : null}
      </table>
    )
  },

  str: props => withOptionalSpan(props.attributes, props.node.text),

  soft_break: props => withOptionalSpan(props.attributes, "\n"),

  hard_break: props => <br {...props.attributes} />,

  non_breaking_space: props => withOptionalSpan(props.attributes, "\u00A0"),

  symb: props => withOptionalSpan(props.attributes, `:${props.node.alias}:`),

  verbatim: props => <code {...props.attributes}>{props.node.text}</code>,

  raw_inline: props =>
    props.options.skipHtml ? null : (
      <span {...props.attributes} data-format={props.node.format}>
        {props.node.text}
      </span>
    ),

  inline_math: props => (
    <span {...props.attributes} class={mergeClass(props.attributes.class, "math inline")}>
      {props.node.text}
    </span>
  ),

  display_math: props => (
    <span {...props.attributes} class={mergeClass(props.attributes.class, "math display")}>
      {props.node.text}
    </span>
  ),

  url: props => (
    <a {...props.attributes} href={props.href}>
      {props.node.text}
    </a>
  ),

  email: props => (
    <a {...props.attributes} href={props.href}>
      {props.node.text}
    </a>
  ),

  footnote_reference: props => (
    <sup
      {...props.attributes}
      class={mergeClass(props.attributes.class, "djot-footnote-ref")}
      data-label={props.node.text}
    >
      {props.footnote ? (
        <a href={`#${props.footnote.targetId}`} id={props.footnote.id} role={"doc-noteref" as any}>
          {props.footnote.number}
        </a>
      ) : (
        props.node.text
      )}
    </sup>
  ),

  smart_punctuation: props =>
    withOptionalSpan(props.attributes, smartPunctuationText(props.node.type)),

  emph: props => <em {...props.attributes}>{props.children}</em>,

  strong: props => <strong {...props.attributes}>{props.children}</strong>,

  link: props => (
    <a {...props.attributes} href={props.href}>
      {props.children}
    </a>
  ),

  image: props =>
    props.src ? (
      <img {...props.attributes} src={props.src} alt={props.alt} />
    ) : (
      <span class="djot-image-fallback">{props.alt}</span>
    ),

  span: props => <span {...props.attributes}>{props.children}</span>,

  mark: props => <mark {...props.attributes}>{props.children}</mark>,

  superscript: props => <sup {...props.attributes}>{props.children}</sup>,

  subscript: props => <sub {...props.attributes}>{props.children}</sub>,

  insert: props => <ins {...props.attributes}>{props.children}</ins>,

  delete: props => <del {...props.attributes}>{props.children}</del>,

  double_quoted: props => <q {...props.attributes}>{props.children}</q>,

  single_quoted: props => <q {...props.attributes}>{props.children}</q>,

  list_item: props => (
    <li {...props.attributes}>
      {props.tight ? (
        <TightContent
          blocks={props.node.children}
          renderNode={props.renderNode}
          renderChildren={props.renderChildren}
        />
      ) : (
        props.children
      )}
    </li>
  ),

  task_list_item: props => (
    <li {...props.attributes}>
      <input type="checkbox" checked={props.checked} disabled />{" "}
      {props.tight ? (
        <TightContent
          blocks={props.node.children}
          renderNode={props.renderNode}
          renderChildren={props.renderChildren}
        />
      ) : (
        props.children
      )}
    </li>
  ),

  definition_list_item: props => <>{props.children}</>,

  term: props => <dt {...props.attributes}>{props.children}</dt>,

  definition: props => <dd {...props.attributes}>{props.children}</dd>,

  row: props => <tr {...props.attributes}>{props.children}</tr>,

  cell: props => {
    const tag = props.node.head ? "th" : "td"
    const rawStyle = props.attributes.style
    const style: string | JSX.CSSProperties | undefined = props.align
      ? typeof rawStyle === "string" && rawStyle.length > 0
        ? `${rawStyle}; text-align: ${props.align}`
        : { "text-align": props.align }
      : typeof rawStyle === "string"
        ? rawStyle
        : undefined

    return (
      <Dynamic component={tag} {...props.attributes} style={style}>
        {props.children}
      </Dynamic>
    )
  },

  caption: props => <caption {...props.attributes}>{props.children}</caption>,

  footnote: props => {
    const info = props.footnote
    const id =
      info?.id ??
      (typeof props.attributes.id === "string" && props.attributes.id.length > 0
        ? props.attributes.id
        : undefined)

    return (
      <div
        {...props.attributes}
        id={id}
        class={mergeClass(props.attributes.class, "djot-footnote")}
        data-label={props.node.label}
      >
        {props.children}
        {info ? (
          <a
            href={`#${info.backlinkId}`}
            class="djot-footnote-backref"
            role={"doc-backlink" as any}
            aria-label="Back to reference"
          >
            ↩︎
          </a>
        ) : null}
      </div>
    )
  },

  reference: () => null
}

export type { ComponentProps }
