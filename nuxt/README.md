# NodePen Nuxt layer

A Vue version of the NodePen editor. It shares its store and its theme with the React version in `../src`. So far it draws each node as a plain box; pan, zoom, ports and wires come next.

## Run the playground

```sh
npm install && npm run build   # in the repo root: the layer uses ../dist
cd nuxt
npm install
npm run dev
```

## Use it in an app

```ts
// nuxt.config.ts
export default defineNuxtConfig({ extends: ['../nodepen-nodes/nuxt'] })
```

```vue
<NodePenEditor :document :templates />
```

## Theme it

Change a base colour to restyle everything, or a part's own variable to restyle one thing:

```css
:root {
    --np-ink: #312e81;
    --np-node-fill: #fde68a;
}
```

The base variables are in [`tokens.css`](../src/theme/tokens.css) and the parts in [`parts.css`](../src/theme/parts.css). Both sit in the `nodes` CSS layer, so your normal CSS wins without `!important`. For the dark preset, add the class `np-theme-dark` to `<html>`.
