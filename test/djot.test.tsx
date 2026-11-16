import { afterEach, describe, expect, test } from "vitest"
import { render } from "solid-js/web"
import { createSignal } from "solid-js"
import type { JSX } from "solid-js"
import { Djot } from "../src/index"

let dispose: (() => void) | undefined

function mount(view: () => JSX.Element): HTMLDivElement {
  const container = document.createElement("div")
  document.body.appendChild(container)
  dispose = render(view, container)
  return container
}

afterEach(() => {
  dispose?.()
  dispose = undefined
  document.body.innerHTML = ""
})

describe("Djot", () => {
  test("renders common block and inline elements", () => {
    const container = mount(() => (
      <Djot>{`# Hello _world_

A [link](https://example.com) and *strong* text.

> quoted

\`\`\`js
const x = 1
\`\`\`
`}</Djot>
    ))

    expect(container.querySelector(".djot")).not.toBeNull()
    expect(container.querySelector("h1")?.textContent).toBe("Hello world")
    expect(container.querySelector("em")?.textContent).toBe("world")
    expect(container.querySelector("strong")?.textContent).toBe("strong")
    expect(container.querySelector("a")?.getAttribute("href")).toBe("https://example.com")
    expect(container.querySelector("blockquote")?.textContent).toContain("quoted")
    expect(container.querySelector("pre code")?.textContent).toContain("const x = 1")
    expect(container.querySelector("code")?.getAttribute("data-lang")).toBe("js")
    expect(container.querySelector("code")?.getAttribute("class")).toBe("language-js")
  })

  test("accepts the legacy text prop", () => {
    const container = mount(() => <Djot text={"# Legacy"} />)
    expect(container.querySelector("h1")?.textContent).toBe("Legacy")
  })

  test("joins multiple source children without separators", () => {
    const container = mount(() => (
      <Djot>
        {"# Multi"}
        {"part\n"}
      </Djot>
    ))
    expect(container.querySelector("h1")?.textContent).toBe("Multipart")
  })

  test("renders raw HTML as escaped text, never as markup", () => {
    const container = mount(() => (
      <Djot>{`\`<img src=x onerror=alert(1)>\`{=html}

\`\`\`=html
<script>alert(1)</script>
\`\`\`
`}</Djot>
    ))

    expect(container.querySelector("script")).toBeNull()
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector("pre[data-format='html']")?.textContent).toContain("<script>")
    expect(container.querySelector("span[data-format='html']")?.textContent).toContain("<img")
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>")
  })

  test("skipHtml removes raw nodes entirely", () => {
    const container = mount(() => (
      <Djot skipHtml>{`\`<b>inline</b>\`{=html}

\`\`\`=html
<b>block</b>
\`\`\`
`}</Djot>
    ))

    expect(container.querySelector("[data-format]")).toBeNull()
    expect(container.textContent).not.toContain("<b>")
  })

  test("skipHtml also skips overridden raw components", () => {
    const container = mount(() => (
      <Djot
        skipHtml
        components={{
          raw_inline: props => <mark>{props.node.text}</mark>
        }}
      >{`\`<b>inline</b>\`{=html}`}</Djot>
    ))

    expect(container.querySelector("mark")).toBeNull()
    expect(container.textContent).not.toContain("inline")
  })

  test("drops event handlers and unknown/unsafe attributes", () => {
    const container = mount(() => (
      <Djot>{`[click](https://example.com){onclick="alert(1)" innerhtml="<b>x</b>" ref="x" title="ok"}`}</Djot>
    ))

    const link = container.querySelector("a")
    expect(link?.getAttribute("onclick")).toBeNull()
    expect(link?.getAttribute("innerhtml")).toBeNull()
    expect(link?.getAttribute("ref")).toBeNull()
    expect(link?.getAttribute("title")).toBe("ok")
    expect(container.querySelector("b")).toBeNull()
  })

  test("does not accept inherited object property names as attributes", () => {
    const container = mount(() => (
      <Djot>{`text{tostring="x" constructor="y" hasownproperty="z" valueof="w"}`}</Djot>
    ))

    expect(container.querySelector("span")).toBeNull()
    expect(container.textContent).toBe("text")
  })

  test("filters dangerous URL schemes", () => {
    const container = mount(() => (
      <Djot>{`[bad](javascript:alert(1)) [data](data:text/html,<script>alert(1)</script>)

<javascript:alert(1)>

![bad image](javascript:alert(1))
`}</Djot>
    ))

    const links = [...container.querySelectorAll("a")]
    expect(links[0]?.getAttribute("href")).toBeNull()
    expect(links[1]?.getAttribute("href")).toBeNull()
    expect(links[2]?.getAttribute("href")).toBeNull()
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector(".djot-image-fallback")?.textContent).toBe("bad image")
  })

  test("keeps safe absolute, relative and mailto URLs", () => {
    const container = mount(() => (
      <Djot>{`[a](https://example.com) [b](/relative) [c](#fragment) [d](mailto:a@example.com)`}</Djot>
    ))

    const links = [...container.querySelectorAll("a")]
    expect(links.map(link => link.getAttribute("href"))).toEqual([
      "https://example.com",
      "/relative",
      "#fragment",
      "mailto:a@example.com"
    ])
  })

  test("renders link references and auto references", () => {
    const container = mount(() => (
      <Djot>{`# Hello world

[link][ref] and [Hello world][]

[ref]: https://example.com
`}</Djot>
    ))

    const links = [...container.querySelectorAll("a")]
    expect(links[0]?.getAttribute("href")).toBe("https://example.com")
    expect(links[1]?.getAttribute("href")).toBe("#Hello-world")
  })

  test("applies attributes to inline text through a span", () => {
    const container = mount(() => <Djot>{`hello{.greeting data-x="1"}`}</Djot>)

    const span = container.querySelector("span.greeting")
    expect(span?.textContent).toBe("hello")
    expect(span?.getAttribute("data-x")).toBe("1")
  })

  test("inline styles are removed by default", () => {
    const container = mount(() => <Djot>{`styled{style="color: red; position: fixed"}`}</Djot>)

    expect(container.querySelector("[style]")).toBeNull()
    expect(container.textContent).toBe("styled")
  })

  test("allowStyles keeps only harmless CSS", () => {
    const container = mount(() => (
      <Djot
        allowStyles
      >{`styled{style="color: red; background: url(javascript:alert(1)); position: fixed; font-weight: bold"}`}</Djot>
    ))

    const styled = container.querySelector("[style]") as HTMLElement
    expect(styled.style.color).toBe("red")
    expect(styled.style.fontWeight).toBe("bold")
    expect(styled.style.background).toBe("")
    expect(styled.style.position).toBe("")
    expect(styled.getAttribute("style")).not.toContain("javascript")
  })

  test("tables get proper thead/tbody sections and alignment", () => {
    const container = mount(() => (
      <Djot>{`| a | b |
|:--|--:|
| 1 | 2 |
`}</Djot>
    ))

    expect(container.querySelector("thead th")?.textContent).toBe("a")
    expect(container.querySelector("tbody td")?.textContent).toBe("1")
    expect((container.querySelector("th") as HTMLElement).style.textAlign).toBe("left")
    expect((container.querySelectorAll("th")[1] as HTMLElement).style.textAlign).toBe("right")
  })

  test("tight lists do not wrap item content in paragraphs", () => {
    const container = mount(() => (
      <Djot>{`- one
- two
`}</Djot>
    ))

    expect(container.querySelectorAll("li")).toHaveLength(2)
    expect(container.querySelector("li > p")).toBeNull()
    expect(container.querySelector("ul")?.textContent).toContain("one")
  })

  test("loose lists keep paragraphs", () => {
    const container = mount(() => (
      <Djot>{`- one

- two
`}</Djot>
    ))

    expect(container.querySelectorAll("li > p")).toHaveLength(2)
  })

  test("ordered lists keep their style and start value", () => {
    const container = mount(() => (
      <Djot>{`(a) one
(b) two

5) five
6) six
`}</Djot>
    ))

    const lists = [...container.querySelectorAll("ol")]
    expect(lists[0].getAttribute("type")).toBe("a")
    expect(lists[0].getAttribute("start")).toBe("1")
    expect(lists[1].getAttribute("type")).toBe("1")
    expect(lists[1].getAttribute("start")).toBe("5")
  })

  test("an explicit type attribute on an ordered list wins", () => {
    const container = mount(() => <Djot>{"{type=I}\n1. one\n2. two\n"}</Djot>)
    expect(container.querySelector("ol")?.getAttribute("type")).toBe("I")
  })

  test("task lists render disabled checkboxes", () => {
    const container = mount(() => (
      <Djot>{`- [x] done
- [ ] todo
`}</Djot>
    ))

    const inputs = [...container.querySelectorAll<HTMLInputElement>("input[type=checkbox]")]
    expect(inputs).toHaveLength(2)
    expect(inputs[0].checked).toBe(true)
    expect(inputs[1].checked).toBe(false)
    expect(inputs[0].disabled).toBe(true)
  })

  test("footnotes are numbered, linked, and rendered once", () => {
    const container = mount(() => (
      <Djot idPrefix="djot-">{`a[^1] b[^1] c[^2]

[^1]: first note
[^2]: second note
[^3]: unused note
`}</Djot>
    ))

    const refs = [...container.querySelectorAll(".djot-footnote-ref a")]
    expect(refs.map(ref => ref.textContent)).toEqual(["1", "1", "2"])
    expect(refs[0].getAttribute("href")).toBe("#djot-fn-1")
    expect(refs[0].getAttribute("id")).toBe("djot-fnref-1")
    expect(refs[1].getAttribute("id")).toBe("djot-fnref-1-2")
    expect(refs[2].getAttribute("href")).toBe("#djot-fn-2")

    const footnotes = [...container.querySelectorAll(".djot-footnote")]
    expect(footnotes).toHaveLength(2)
    expect(footnotes[0].id).toBe("djot-fn-1")
    expect(footnotes[0].textContent).toContain("first note")
    expect(footnotes[0].querySelector("a")?.getAttribute("href")).toBe("#djot-fnref-1")
    expect(footnotes[1].textContent).toContain("second note")
    expect(container.textContent).not.toContain("unused note")
  })

  test("footnote ids are unique per instance", () => {
    const source = "a[^1]\n\n[^1]: note\n"
    const container = mount(() => (
      <>
        <Djot>{source}</Djot>
        <Djot>{source}</Djot>
      </>
    ))

    const ids = [...container.querySelectorAll("[id]")].map(element => element.id)
    expect(ids).toHaveLength(4)
    expect(new Set(ids).size).toBe(4)
    for (const ref of container.querySelectorAll(".djot-footnote-ref a")) {
      expect(container.querySelector(ref.getAttribute("href")!)).not.toBeNull()
    }
  })

  test("does not confuse footnote labels with object prototype properties", () => {
    const container = mount(() => (
      <Djot>{`a[^toString] b[^__proto__]

[^__proto__]: proto note
`}</Djot>
    ))

    const refs = [...container.querySelectorAll(".djot-footnote-ref")]
    expect(refs[0].querySelector("a")).toBeNull()
    expect(refs[0].textContent).toBe("toString")
    expect(refs[1].querySelector("a")?.textContent).toBe("1")

    const footnotes = [...container.querySelectorAll(".djot-footnote")]
    expect(footnotes).toHaveLength(1)
    expect(footnotes[0].textContent).toContain("proto note")
  })

  test("computes image alt text from nested inline nodes", () => {
    const container = mount(() => <Djot>{`![*alt* text](image.png){width="20"}`}</Djot>)

    const image = container.querySelector("img")
    expect(image?.getAttribute("alt")).toBe("alt text")
    expect(image?.getAttribute("src")).toBe("image.png")
    expect(image?.getAttribute("width")).toBe("20")
  })

  test("sanitizes srcset candidates individually", () => {
    const container = mount(() => (
      <Djot>{`![alt](safe.png){srcset="safe.png 1x, javascript:alert(1) 2x, other.png 3x"}`}</Djot>
    ))

    const image = container.querySelector("img")
    expect(image?.getAttribute("srcset")).toBe("safe.png 1x, other.png 3x")
  })

  test("allows overriding any default component", () => {
    const container = mount(() => (
      <Djot
        components={{
          heading: props => <h2 class="custom-heading">{props.children}</h2>,
          link: props => (
            <a class="custom-link" href={props.href} data-external="true">
              {props.children}
            </a>
          )
        }}
      >{`# Hi

[link](https://example.com)`}</Djot>
    ))

    expect(container.querySelector("h1")).toBeNull()
    expect(container.querySelector("h2.custom-heading")?.textContent).toBe("Hi")
    expect(container.querySelector("a.custom-link")?.getAttribute("href")).toBe(
      "https://example.com"
    )
    expect(container.querySelector("a.custom-link")?.getAttribute("data-external")).toBe("true")
  })

  test("supports the deprecated renderers alias", () => {
    const container = mount(() => (
      <Djot renderers={{ heading: props => <h3>{props.children}</h3> }}>{`# Hi`}</Djot>
    ))

    expect(container.querySelector("h3")?.textContent).toBe("Hi")
  })

  test("adds noopener/noreferrer for new-window links and drops opener", () => {
    const container = mount(() => (
      <Djot>{`[safe](https://example.com){target="_blank" rel="opener nofollow"}`}</Djot>
    ))

    const rel = (container.querySelector("a")?.getAttribute("rel") ?? "").split(/\s+/)
    expect(rel).toContain("noopener")
    expect(rel).toContain("noreferrer")
    expect(rel).toContain("nofollow")
    expect(rel).not.toContain("opener")
  })

  test("custom urlTransform cannot bypass protocol filtering", () => {
    const container = mount(() => (
      <Djot urlTransform={() => "javascript:alert(1)"}>{`[bad](https://example.com)`}</Djot>
    ))

    expect(container.querySelector("a")?.getAttribute("href")).toBeNull()
  })

  test("custom allowedProtocols can opt in to another scheme", () => {
    const container = mount(() => (
      <Djot allowedProtocols={["myapp:"]}>{`[ok](myapp://open/thing)`}</Djot>
    ))

    expect(container.querySelector("a")?.getAttribute("href")).toBe("myapp://open/thing")
  })

  test("code blocks and verbatim keep their content as text", () => {
    const container = mount(() => (
      <Djot>{`\`\`\`
<script>alert(1)</script>
\`\`\`

\`<b>inline</b>\`
`}</Djot>
    ))

    expect(container.querySelector("script")).toBeNull()
    expect(container.querySelector("b")).toBeNull()
    expect(container.querySelector("pre")?.textContent).toContain("<script>alert(1)</script>")
    expect(container.querySelector("p code")?.textContent).toBe("<b>inline</b>")
  })

  test("supports definition lists, inserts, deletes, marks and quotes", () => {
    const container = mount(() => (
      <Djot>{`: orange

  A citrus fruit.

{+inserted+} {-deleted-} {=marked=} "quoted" 'single'
`}</Djot>
    ))

    expect(container.querySelector("dl")).not.toBeNull()
    expect(container.querySelector("ins")?.textContent).toBe("inserted")
    expect(container.querySelector("del")?.textContent).toBe("deleted")
    expect(container.querySelector("mark")?.textContent).toBe("marked")
    expect(container.querySelectorAll("q")).toHaveLength(2)
  })

  test("renders symbols as text", () => {
    const container = mount(() => <Djot>{`:smile:`}</Djot>)
    expect(container.textContent).toBe(":smile:")
  })

  test("renders smart punctuation as typographic characters", () => {
    const container = mount(() => <Djot>{`a--b c---d e... "double" 'single'`}</Djot>)

    expect(container.textContent).toContain("a\u2013b c\u2014d e\u2026")
    expect(container.querySelectorAll("q")).toHaveLength(2)
  })

  test("inlines and display math use spans", () => {
    const container = mount(() => (
      <Djot>{`Einstein derived $\`e=mc^2\` and Pythagoras proved $$\`x^n + y^n = z^n\`.`}</Djot>
    ))

    expect(container.querySelector("span.math.inline")?.textContent).toBe("e=mc^2")
    expect(container.querySelector("span.math.display")?.textContent).toBe("x^n + y^n = z^n")
    expect(container.querySelector("div.math")).toBeNull()
  })

  test("copies attributes from reference definitions", () => {
    const container = mount(() => (
      <Djot>{`{title="from reference" .from-reference}
[ref]: /url

[ref][]
`}</Djot>
    ))

    const link = container.querySelector("a")
    expect(link?.getAttribute("href")).toBe("/url")
    expect(link?.getAttribute("title")).toBe("from reference")
    expect(link?.getAttribute("class")).toBe("from-reference")
  })

  test("updates when the source changes", async () => {
    const [source, setSource] = createSignal("# One")
    const container = mount(() => <Djot>{source()}</Djot>)

    expect(container.querySelector("h1")?.textContent).toBe("One")

    setSource("# Two")
    await Promise.resolve()

    expect(container.querySelector("h1")?.textContent).toBe("Two")
  })
})
