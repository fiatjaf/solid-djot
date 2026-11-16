import { fileURLToPath } from "node:url"
import { dirname } from "node:path"
import { defineConfig } from "vite"
import solid from "vite-plugin-solid"

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root,
  plugins: [solid()]
})
