export PATH := "./node_modules/.bin:" + env_var('PATH')

build:
  vite build && tsc -p tsconfig.build.json

demo:
  vite --config demo/vite.config.ts

format:
  prettier --write .

publish: build
  jsr publish
  npm publish
