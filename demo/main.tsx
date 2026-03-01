import { For, render } from "solid-js/web"
import { SolidDjot } from "../src/SolidDjot"

const sample = `# Solid Djot Demo

This is *djot* with a [link](https://example.com).

- One
- Two
- Three

1. First
2. Second

> A block quote with **strong** text.

\`\`\`js
console.log("hello djot");
\`\`\`
`

render(
  () => (
    <main style={{ "font-family": "Georgia, serif", padding: "2rem", "max-width": "720px" }}>
      <SolidDjot
        text={sample}
        renderers={{
          heading: props => (
            <h1 style={{ "letter-spacing": "0.04em", "text-transform": "uppercase" }}>
              {props.renderChildren(props.node.children)}
            </h1>
          ),
          bullet_list: props => (
            <For each={props.node.children}>
              {item => (
                <span>
                  <span style="color: blue">{props.renderChildren(item.children)}</span>,&nbsp;
                </span>
              )}
            </For>
          )
        }}
      />
    </main>
  ),
  document.getElementById("root") as HTMLElement
)
