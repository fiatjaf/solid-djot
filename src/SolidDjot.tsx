import type { Component, JSX } from "solid-js"
import { For, createMemo } from "solid-js"
import { parse } from "@djot/djot"
import type * as Djot from "@djot/djot"

type RendererProps<T extends Djot.AstNode> = {
  node: T
  renderNode: (node: Djot.AstNode) => JSX.Element
  renderChildren: (children: Djot.AstNode[] | undefined) => JSX.Element
  doc: Djot.Doc
}

type Renderers = {
  doc: Component<RendererProps<Djot.Doc>>
  para: Component<RendererProps<Djot.Para>>
  heading: Component<RendererProps<Djot.Heading>>
  thematic_break: Component<RendererProps<Djot.ThematicBreak>>
  section: Component<RendererProps<Djot.Section>>
  div: Component<RendererProps<Djot.Div>>
  code_block: Component<RendererProps<Djot.CodeBlock>>
  raw_block: Component<RendererProps<Djot.RawBlock>>
  block_quote: Component<RendererProps<Djot.BlockQuote>>
  ordered_list: Component<RendererProps<Djot.OrderedList>>
  bullet_list: Component<RendererProps<Djot.BulletList>>
  task_list: Component<RendererProps<Djot.TaskList>>
  definition_list: Component<RendererProps<Djot.DefinitionList>>
  table: Component<RendererProps<Djot.Table>>
  str: Component<RendererProps<Djot.Str>>
  soft_break: Component<RendererProps<Djot.SoftBreak>>
  hard_break: Component<RendererProps<Djot.HardBreak>>
  non_breaking_space: Component<RendererProps<Djot.NonBreakingSpace>>
  symb: Component<RendererProps<Djot.Symb>>
  verbatim: Component<RendererProps<Djot.Verbatim>>
  raw_inline: Component<RendererProps<Djot.RawInline>>
  inline_math: Component<RendererProps<Djot.InlineMath>>
  display_math: Component<RendererProps<Djot.DisplayMath>>
  url: Component<RendererProps<Djot.Url>>
  email: Component<RendererProps<Djot.Email>>
  footnote_reference: Component<RendererProps<Djot.FootnoteReference>>
  smart_punctuation: Component<RendererProps<Djot.SmartPunctuation>>
  emph: Component<RendererProps<Djot.Emph>>
  strong: Component<RendererProps<Djot.Strong>>
  link: Component<RendererProps<Djot.Link>>
  image: Component<RendererProps<Djot.Image>>
  span: Component<RendererProps<Djot.Span>>
  mark: Component<RendererProps<Djot.Mark>>
  superscript: Component<RendererProps<Djot.Superscript>>
  subscript: Component<RendererProps<Djot.Subscript>>
  insert: Component<RendererProps<Djot.Insert>>
  delete: Component<RendererProps<Djot.Delete>>
  double_quoted: Component<RendererProps<Djot.DoubleQuoted>>
  single_quoted: Component<RendererProps<Djot.SingleQuoted>>
  list_item: Component<RendererProps<Djot.ListItem>>
  task_list_item: Component<RendererProps<Djot.TaskListItem>>
  definition_list_item: Component<RendererProps<Djot.DefinitionListItem>>
  term: Component<RendererProps<Djot.Term>>
  definition: Component<RendererProps<Djot.Definition>>
  row: Component<RendererProps<Djot.Row>>
  cell: Component<RendererProps<Djot.Cell>>
  caption: Component<RendererProps<Djot.Caption>>
  footnote: Component<RendererProps<Djot.Footnote>>
  reference: Component<RendererProps<Djot.Reference>>
}

type RendererOverrides = Partial<Renderers>

type SolidDjotProps = {
  text: string
  renderers?: RendererOverrides
}

const attrsFrom = (node: Djot.HasAttributes): Record<string, string> => {
  return { ...(node.attributes ?? {}), ...(node.autoAttributes ?? {}) }
}

const withClass = (attrs: Record<string, string>, className: string) => {
  const existing = attrs.class
  return { ...attrs, class: existing ? `${existing} ${className}` : className }
}

const inlineToText = (nodes: Djot.Inline[] | undefined): string => {
  if (!nodes) return ""
  let out = ""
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
      case "smart_punctuation":
        out += node.text
        break
      case "symb":
        out += node.alias
        break
      case "soft_break":
      case "hard_break":
      case "non_breaking_space":
        out += " "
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
        out += inlineToText(node.children)
        break
      default:
        break
    }
  }
  return out
}

const resolveReference = (doc: Djot.Doc, label: string | undefined) => {
  if (!label) return undefined
  return doc.references[label] ?? doc.autoReferences[label]
}

const orderedListType = (style: Djot.OrderedListStyle): "a" | "A" | "i" | "I" | "1" | undefined => {
  if (style.startsWith("a")) return "a"
  if (style.startsWith("A")) return "A"
  if (style.startsWith("i")) return "i"
  if (style.startsWith("I")) return "I"
  if (style.startsWith("1")) return "1"
  return undefined
}

const defaultRenderers: Renderers = {
  doc: props => {
    const footnotes = Object.values(props.node.footnotes ?? {}).sort((a, b) =>
      a.label.localeCompare(b.label)
    )
    return (
      <div {...attrsFrom(props.node)}>
        {props.renderChildren(props.node.children)}
        <For each={footnotes}>
          {footnote => (
            <div class="djot-footnote" data-label={footnote.label}>
              {props.renderNode(footnote)}
            </div>
          )}
        </For>
      </div>
    )
  },
  para: props => <p {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</p>,
  heading: props => {
    const Tag = `h${props.node.level}` as keyof JSX.IntrinsicElements
    return <Tag {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</Tag>
  },
  thematic_break: props => <hr {...attrsFrom(props.node)} />,
  section: props => (
    <section {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</section>
  ),
  div: props => <div {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</div>,
  code_block: props => (
    <pre {...attrsFrom(props.node)}>
      <code data-lang={props.node.lang ?? undefined}>{props.node.text}</code>
    </pre>
  ),
  raw_block: props => (
    <pre {...attrsFrom(props.node)} data-format={props.node.format}>
      {props.node.text}
    </pre>
  ),
  block_quote: props => (
    <blockquote {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</blockquote>
  ),
  ordered_list: props => (
    <ol
      {...attrsFrom(props.node)}
      type={orderedListType(props.node.style)}
      start={props.node.start}
      data-style={props.node.style}
    >
      {props.renderChildren(props.node.children)}
    </ol>
  ),
  bullet_list: props => (
    <ul {...attrsFrom(props.node)} data-style={props.node.style}>
      {props.renderChildren(props.node.children)}
    </ul>
  ),
  task_list: props => (
    <ul {...withClass(attrsFrom(props.node), "task-list")}>
      {props.renderChildren(props.node.children)}
    </ul>
  ),
  definition_list: props => (
    <dl {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</dl>
  ),
  table: props => {
    const [caption, ...rows] = props.node.children
    return (
      <table {...attrsFrom(props.node)}>
        {props.renderNode(caption)}
        <tbody>{props.renderChildren(rows)}</tbody>
      </table>
    )
  },
  str: props => props.node.text,
  soft_break: () => " ",
  hard_break: () => <br />,
  non_breaking_space: () => "\u00A0",
  symb: props => props.node.alias,
  verbatim: props => <code {...attrsFrom(props.node)}>{props.node.text}</code>,
  raw_inline: props => (
    <span {...attrsFrom(props.node)} data-format={props.node.format}>
      {props.node.text}
    </span>
  ),
  inline_math: props => (
    <span {...withClass(attrsFrom(props.node), "math inline")}>{props.node.text}</span>
  ),
  display_math: props => (
    <div {...withClass(attrsFrom(props.node), "math display")}>{props.node.text}</div>
  ),
  url: props => (
    <a {...attrsFrom(props.node)} href={props.node.text}>
      {props.node.text}
    </a>
  ),
  email: props => (
    <a {...attrsFrom(props.node)} href={`mailto:${props.node.text}`}>
      {props.node.text}
    </a>
  ),
  footnote_reference: props => (
    <sup {...withClass(attrsFrom(props.node), "footnote-ref")} data-label={props.node.text}>
      {props.node.text}
    </sup>
  ),
  smart_punctuation: props => props.node.text,
  emph: props => <em {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</em>,
  strong: props => (
    <strong {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</strong>
  ),
  link: props => {
    const reference = resolveReference(props.doc, props.node.reference)
    const href = props.node.destination ?? reference?.destination ?? ""
    return (
      <a {...attrsFrom(props.node)} href={href || undefined}>
        {props.renderChildren(props.node.children)}
      </a>
    )
  },
  image: props => {
    const reference = resolveReference(props.doc, props.node.reference)
    const src = props.node.destination ?? reference?.destination ?? ""
    return (
      <img
        {...attrsFrom(props.node)}
        src={src || undefined}
        alt={inlineToText(props.node.children)}
      />
    )
  },
  span: props => (
    <span {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</span>
  ),
  mark: props => (
    <mark {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</mark>
  ),
  superscript: props => (
    <sup {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</sup>
  ),
  subscript: props => (
    <sub {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</sub>
  ),
  insert: props => (
    <ins {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</ins>
  ),
  delete: props => (
    <del {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</del>
  ),
  double_quoted: props => (
    <q {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</q>
  ),
  single_quoted: props => (
    <q {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</q>
  ),
  list_item: props => (
    <li {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</li>
  ),
  task_list_item: props => (
    <li {...attrsFrom(props.node)}>
      <input type="checkbox" checked={props.node.checkbox === "checked"} disabled />
      {props.renderChildren(props.node.children)}
    </li>
  ),
  definition_list_item: props => <>{props.renderChildren(props.node.children)}</>,
  term: props => <dt {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</dt>,
  definition: props => (
    <dd {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</dd>
  ),
  row: props => <tr {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</tr>,
  cell: props => {
    const Tag = (props.node.head ? "th" : "td") as keyof JSX.IntrinsicElements
    const align = props.node.align === "default" ? undefined : props.node.align
    return (
      <Tag {...attrsFrom(props.node)} style={{ "text-align": align }}>
        {props.renderChildren(props.node.children)}
      </Tag>
    )
  },
  caption: props => (
    <caption {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</caption>
  ),
  footnote: props => (
    <div {...attrsFrom(props.node)}>{props.renderChildren(props.node.children)}</div>
  ),
  reference: () => null
}

const SolidDjot: Component<SolidDjotProps> = props => {
  const ast = createMemo(() => parse(props.text))
  const renderers = createMemo(() => ({ ...defaultRenderers, ...(props.renderers ?? {}) }))

  const renderNode = (node: Djot.AstNode): JSX.Element => {
    const renderer = renderers()[node.tag as keyof Renderers] as Component<any> | undefined
    if (!renderer) return null
    return renderer({ node, renderNode, renderChildren, doc: ast() })
  }

  const renderChildren = (children: Djot.AstNode[] | undefined): JSX.Element => (
    <For each={children ?? []}>{child => renderNode(child)}</For>
  )

  return <>{renderNode(ast())}</>
}

export type { SolidDjotProps, Renderers, RendererOverrides, RendererProps }
export { SolidDjot, defaultRenderers }
