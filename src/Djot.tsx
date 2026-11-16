import { For, createMemo, createUniqueId } from "solid-js"
import type { Component, JSX } from "solid-js"
import { createComponent } from "solid-js"
import { parse } from "@djot/djot"
import type * as DjotAst from "@djot/djot"
import { defaultComponents } from "./components.tsx"
import { buildFootnoteIndex, elementTag, getExtraProps, referenceAttributes } from "./props.ts"
import { sanitizeAttributes } from "./sanitize.ts"
import type { DjotProps, ResolvedOptions } from "./types.ts"

/**
 * Renders a Djot document.
 *
 * ```tsx
 * <Djot>{source}</Djot>
 * ```
 *
 * Every AST tag is rendered by a Solid component from `defaultComponents`,
 * and any of them can be replaced through `components`.
 */
const Djot: Component<DjotProps> = props => {
  const source = createMemo(() => {
    const value = props.children ?? props.text ?? ""
    // `<Djot>{a}{b}</Djot>` passes an array; join it instead of comma-separating.
    if (Array.isArray(value)) return value.join("")
    return typeof value === "string" ? value : String(value)
  })

  const doc = createMemo(() => parse(source(), props.parseOptions))

  const options = createMemo<ResolvedOptions>(() => ({
    skipHtml: props.skipHtml ?? false,
    allowStyles: props.allowStyles ?? false,
    allowedProtocols: props.allowedProtocols,
    urlTransform: props.urlTransform
  }))

  const instanceId = createUniqueId()
  const footnoteIndex = createMemo(() =>
    buildFootnoteIndex(doc(), props.idPrefix ?? `djot-${instanceId}-`)
  )

  const allComponents = createMemo(() => ({
    ...defaultComponents,
    ...(props.renderers ?? {}),
    ...(props.components ?? {})
  }))

  function renderChildren(children?: readonly DjotAst.AstNode[], tight?: boolean): JSX.Element {
    return children && children.length > 0 ? (
      <For each={children as DjotAst.AstNode[]}>{child => renderNode(child, tight)}</For>
    ) : null
  }

  function renderNode(node: DjotAst.AstNode, tight?: boolean): JSX.Element {
    const currentDoc = doc()
    const currentOptions = options()
    const currentFootnoteIndex = footnoteIndex()

    if (currentOptions.skipHtml && (node.tag === "raw_block" || node.tag === "raw_inline")) {
      return null
    }

    const component = (allComponents()[node.tag] ?? defaultComponents[node.tag]) as
      Component<any> | undefined

    if (!component) return null

    const base = {
      node,
      doc: currentDoc,
      options: currentOptions,
      footnoteIndex: currentFootnoteIndex,
      attributes: sanitizeAttributes(
        node,
        elementTag(node),
        currentOptions,
        referenceAttributes(node, currentDoc)
      ),
      renderNode,
      renderChildren,
      ...getExtraProps(node, currentDoc, currentFootnoteIndex, currentOptions)
    }

    const childNodes = (node as DjotAst.AstNode & { children?: DjotAst.AstNode[] }).children
    const childTight =
      node.tag === "bullet_list" || node.tag === "ordered_list" || node.tag === "task_list"
        ? node.tight
        : undefined

    // Pass children as a getter so custom components keep their own owner and
    // Solid context is inherited by nested renderers.
    const componentProps = Array.isArray(childNodes)
      ? {
          ...base,
          ...(tight !== undefined ? { tight } : {}),
          get children() {
            return renderChildren(childNodes, childTight)
          }
        }
      : {
          ...base,
          ...(tight !== undefined ? { tight } : {}),
          children: undefined
        }

    return createComponent(component, componentProps)
  }

  return <>{renderNode(doc())}</>
}

export { Djot, Djot as SolidDjot, defaultComponents, defaultComponents as defaultRenderers }
export type { DjotProps, ResolvedOptions } from "./types.ts"
