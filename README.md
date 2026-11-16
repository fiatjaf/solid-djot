# solid-djot

A [Djot](https://djot.net) renderer for [SolidJS](https://www.solidjs.com) where every element is a normal Solid component.

It is inspired by [`react-markdown`](https://github.com/remarkjs/react-markdown):

- the parser is [`@djot/djot`](https://github.com/jgm/djot.js);
- every AST tag has a Solid component;
- any component can be replaced with your own;
- text is always inserted as text nodes, so rendered documents cannot inject HTML;
- dangerous URLs and attributes are stripped by default.

## Install

```sh
npm install solid-djot
# or: pnpm add solid-djot
```

`solid-js` is a peer dependency. `@djot/djot` is installed automatically.

## Usage

```tsx
import { Djot } from "solid-djot"

const source = `
# Hello

This is _djot_ with a [link](https://example.com).
`

export function Post() {
  return <Djot>{source}</Djot>
}
```

The legacy `text` prop also works:

```tsx
<Djot text={source} />
```

By default the document is wrapped in a `<div class="djot">` that contains the
rendered blocks and any referenced footnotes.

## Replacing components

Pass a `components` object. Keys are **Djot AST tags**, not HTML tag names.
Every key is optional; anything you do not override falls back to the safe
default.

```tsx
import { Djot, type Components } from "solid-djot"

const components: Components = {
  heading: props => (
    <h2 id={props.attributes.id} class="post-heading">
      {props.children}
    </h2>
  ),

  link: props => (
    <a href={props.href} target="_blank" rel="noopener noreferrer">
      {props.children}
    </a>
  ),

  code_block: props => (
    <pre class="code-block">
      <code>{props.node.text}</code>
    </pre>
  ),

  image: props => (
    <figure>
      <img src={props.src} alt={props.alt} />
      <figcaption>{props.alt}</figcaption>
    </figure>
  )
}

<Djot components={components}>{source}</Djot>
```

Every renderer receives:

| Prop                    | Description                                                   |
| ----------------------- | ------------------------------------------------------------- |
| `node`                  | The original Djot AST node.                                   |
| `children`              | The rendered children, as a Solid `JSX.Element`.              |
| `doc`                   | The whole parsed `Doc`.                                       |
| `options`               | Resolved renderer options.                                    |
| `footnoteIndex`         | Footnote numbering and id information.                        |
| `attributes`            | Sanitized attributes for the default element, safe to spread. |
| `renderNode(node)`      | Render any single AST node.                                   |
| `renderChildren(nodes)` | Render an array of AST nodes.                                 |

Some tags also receive resolved convenience values:

| Tag                  | Extra props                                          |
| -------------------- | ---------------------------------------------------- |
| `heading`            | `level`                                              |
| `link`               | `href` (reference already resolved and URL-filtered) |
| `image`              | `src`, `alt`                                         |
| `url`, `email`       | `href`                                               |
| `code_block`         | `lang`                                               |
| `ordered_list`       | `start`, `listType`                                  |
| `cell`               | `align`                                              |
| `list_item`          | `tight`                                              |
| `task_list_item`     | `checked`, `tight`                                   |
| `footnote_reference` | `footnote` with `number`, `id`, `targetId`           |
| `footnote`           | `footnote` with `number`, `id`, `backlinkId`         |

The full list of keys is the Djot AST tag list:

```
doc, para, heading, thematic_break, section, div, code_block, raw_block,
block_quote, ordered_list, bullet_list, task_list, definition_list, table,
str, soft_break, hard_break, non_breaking_space, symb, verbatim, raw_inline,
inline_math, display_math, url, email, footnote_reference, smart_punctuation,
emph, strong, link, image, span, mark, superscript, subscript, insert,
delete, double_quoted, single_quoted, list_item, task_list_item,
definition_list_item, term, definition, row, cell, caption, footnote,
reference
```

`renderers` is still accepted as a deprecated alias for `components`.

### Using the helpers

`attributes` is already filtered, so this is safe:

```tsx
para: props => (
  <p {...props.attributes} class="my-paragraph">
    {props.children}
  </p>
)
```

If you are rendering a different element and want a freshly filtered attribute
set, use `sanitizeAttributes`:

```tsx
import { sanitizeAttributes } from "solid-djot"

div: props => <div {...sanitizeAttributes(props.node, "div", props.options)}>{props.children}</div>
```

## Props

| Prop               | Default               | Description                                                 |
| ------------------ | --------------------- | ----------------------------------------------------------- |
| `children`         | `""`                  | Djot source.                                                |
| `text`             | `undefined`           | Alias for `children`.                                       |
| `components`       | `undefined`           | Component overrides keyed by Djot AST tag.                  |
| `renderers`        | `undefined`           | Deprecated alias for `components`.                          |
| `parseOptions`     | `undefined`           | Options forwarded to `@djot/djot`'s `parse`.                |
| `skipHtml`         | `false`               | Do not render `raw_block` / `raw_inline` nodes at all.      |
| `allowStyles`      | `false`               | Allow a filtered subset of inline CSS from Djot attributes. |
| `allowedProtocols` | `[]`                  | Extra URL protocols to allow, in addition to the defaults.  |
| `urlTransform`     | `defaultUrlTransform` | Custom URL transform. Results are still protocol-checked.   |
| `idPrefix`         | unique per instance   | Prefix for generated footnote ids.                          |

## Utilities

Custom renderers can use the same helpers internally:

```ts
import {
  buildFootnoteIndex,
  defaultUrlTransform,
  elementTag,
  footnoteFor,
  inlineText,
  isSafeUrl,
  mergeClass,
  referenceAttributes,
  sanitizeAttributes,
  sanitizeUrlValue,
  smartPunctuationText
} from "solid-djot"
```

- `sanitizeAttributes(node, tagName, options, inheritedAttributes?)` returns the
  safe attribute set for an element.
- `sanitizeUrlValue(url, key, node, options)` applies the URL transform and
  protocol allowlist.
- `isSafeUrl(url, allowedProtocols?)` checks a URL without transforming it.
- `defaultUrlTransform` is the transform used when no custom one is given.
- `inlineText(nodes)` flattens inline nodes to text (used for image alt text).
- `footnoteFor(doc, label)` safely looks up a footnote definition.
- `referenceAttributes(node, doc)` returns attributes inherited from a
  reference definition.
- `smartPunctuationText(type)` maps a `smart_punctuation` type to its
  typographic character.
- `elementTag(node)` returns the element name used by the default renderer.
- `buildFootnoteIndex(doc, idPrefix?)` builds footnote numbering and ids.

## Security model

The default renderer is designed so that untrusted Djot cannot become
untrusted HTML:

1. **No `innerHTML`.** Text, code blocks, raw blocks and raw inlines are all
   inserted through Solid text nodes. Raw Djot content is shown as escaped
   text, never interpreted as markup.
2. **Raw HTML is inert.** A raw block such as

   ````
   ```=html
   <script>alert(1)</script>
   ```
   ````

   is rendered as visible text inside a `<pre>`. Use `skipHtml` to hide it
   completely.

3. **Attribute allowlist.** Only known-safe attributes are kept. Event
   handlers (`onclick`, `onerror`, ...), `innerHTML`, `ref`, `srcdoc`,
   `formaction`, custom-element `is`, and unknown attributes are always
   dropped. `data-*` and `aria-*` are allowed.
4. **URL filtering.** `href`, `src`, `cite`, `srcset` and other URL attributes
   are checked. `javascript:`, `vbscript:`, `data:`, `blob:`, `file:` and
   similar schemes are removed. Relative URLs and fragments are allowed.
   Whitespace/control-character obfuscation and backslash tricks are
   normalised before checking.
5. **Styles are off by default.** Djot `style` attributes are removed unless
   `allowStyles` is set. When enabled, only a small set of harmless CSS
   properties is kept and values containing `url(...)`, `expression(...)`,
   `@import`, escapes, etc. are rejected.
6. **Safe links for new windows.** `target="_blank"` automatically gets
   `rel="noopener noreferrer"`, and `opener` is stripped from `rel`.
7. **Image fallback.** An image with an unsafe or missing `src` is rendered as
   its alt text instead of as an `<img>`.

The custom `urlTransform` is also checked against the protocol allowlist. To
allow a protocol that is not in the default list, add it explicitly:

```tsx
<Djot allowedProtocols={["myapp"]}>{source}</Djot>
```

Custom components are ordinary Solid code and are trusted. If you write a
component that uses `innerHTML`, that is outside the safety guarantees of this
library.

## Differences from react-markdown

- Component keys are Djot AST tags (`heading`, `para`, `link`, ...), not hast
  HTML tag names (`h1`, `p`, `a`, ...).
- Djot has no raw HTML syntax in the Markdown sense. Raw content only comes
  from explicit `=format` blocks/inlines, and the default renderer treats it
  as text.
- Djot-specific nodes such as `section`, `div`, `definition_list`,
  `task_list`, `smart_punctuation` and `footnote_reference` are first-class
  components.
- The parser and AST types come from `@djot/djot`.

## Credits

- Parser: [`@djot/djot`](https://github.com/jgm/djot.js) by John MacFarlane.
- API inspiration: [`react-markdown`](https://github.com/remarkjs/react-markdown).

## License

Public domain. See [LICENSE](./LICENSE).
