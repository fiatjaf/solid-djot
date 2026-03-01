import type { Component } from "solid-js"
import { SolidDjot } from "./SolidDjot"

const Example: Component = () => {
  return (
    <SolidDjot
      text={`# Hello Djot\n\nThis is *djot* with a [link](https://example.com).`}
      renderers={{
        heading: props => (
          <h1 style={{ "text-transform": "uppercase" }}>
            {props.renderChildren(props.node.children)}
          </h1>
        ),
        link: props => (
          <a href={props.node.destination ?? "#"} target="_blank" rel="noreferrer">
            {props.renderChildren(props.node.children)}
          </a>
        )
      }}
    />
  )
}

export { Example }
