import { createSignal } from "solid-js"
import { Dynamic, render } from "solid-js/web"
import { Djot, type Components } from "../src/index"

const sample = `# solid-djot

A safe Djot renderer for Solid. This paragraph has _emphasis_, *strong text*,
a [link](https://example.com), \`inline code\`, and a footnote[^1].

- A bullet
- Another bullet

- [x] A completed task
- [ ] An open task

| Name | Value |
|:-----|------:|
| one  |     1 |
| two  |     2 |

> A quote.

\`\`\`js
console.log("this is a code block")
\`\`\`

[^1]: This footnote is linked and numbered automatically.

\`\`\`=html
<script>alert("raw HTML is rendered as text, not executed")</script>
\`\`\`
`

const components: Components = {
  heading: props => (
    <Dynamic component={`h${props.level}`} id={props.attributes.id} class="demo-heading">
      {props.children}
    </Dynamic>
  ),

  link: props => (
    <a href={props.href} target="_blank" rel="noopener noreferrer">
      {props.children} ↗
    </a>
  ),

  code_block: props => (
    <pre class="demo-code">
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

function App() {
  const [skipHtml, setSkipHtml] = createSignal(false)

  return (
    <main class="page">
      <label class="toggle">
        <input
          type="checkbox"
          checked={skipHtml()}
          onChange={event => setSkipHtml(event.currentTarget.checked)}
        />
        Hide raw HTML blocks
      </label>

      <article>
        <Djot components={components} skipHtml={skipHtml()}>
          {sample}
        </Djot>
      </article>
    </main>
  )
}

render(() => <App />, document.getElementById("root") as HTMLElement)
