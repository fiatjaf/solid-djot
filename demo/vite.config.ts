import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"
import { defineConfig } from "vite"
import solid from "vite-plugin-solid"

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root,
  plugins: [solid()],
  resolve: {
    alias: {
      "@solid-djot": resolve(root, "../src")
    }
  }
})
