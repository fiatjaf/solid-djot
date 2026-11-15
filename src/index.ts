import { Djot } from "./Djot"

export { Djot, SolidDjot, defaultComponents, defaultRenderers } from "./Djot"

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
} from "./types"

export {
  DEFAULT_ALLOWED_PROTOCOLS,
  defaultUrlTransform,
  isSafeUrl,
  sanitizeAttributes,
  sanitizeUrlValue
} from "./sanitize"
export type { SafeAttributes, SanitizeOptions, UrlTransform } from "./sanitize"

export {
  buildFootnoteIndex,
  elementTag,
  footnoteFor,
  inlineText,
  mergeClass,
  referenceAttributes,
  smartPunctuationText
} from "./props"

export default Djot
