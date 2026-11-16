import { Djot } from "./Djot.tsx"

export { Djot, SolidDjot, defaultComponents, defaultRenderers } from "./Djot.tsx"

export type {
  BaseComponentProps,
  ComponentProps,
  Components,
  DefaultComponents,
  DjotOptions,
  DjotParseOptions,
  DjotProps,
  DjotTag,
  FootnoteEntry,
  FootnoteIndex,
  FootnoteReferenceInfo,
  NodeOf,
  RendererOverrides,
  RendererProps,
  Renderers,
  ResolvedOptions
} from "./types.ts"

export {
  DEFAULT_ALLOWED_PROTOCOLS,
  defaultUrlTransform,
  isSafeUrl,
  sanitizeAttributes,
  sanitizeUrlValue
} from "./sanitize.ts"
export type { SafeAttributes, SanitizeOptions, UrlTransform } from "./sanitize.ts"

export {
  buildFootnoteIndex,
  elementTag,
  footnoteFor,
  inlineText,
  mergeClass,
  referenceAttributes,
  smartPunctuationText
} from "./props.ts"

export default Djot
