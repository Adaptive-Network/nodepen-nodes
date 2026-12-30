# NodePen Nuxt layer

A Vue version of the NodePen editor. It shares its store and its theme with the React version in `../src`. So far it is read-only: it draws the grid, generic nodes and wires, with pan and zoom. Other node types are named boxes for now.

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

There are three ways, and each works without the others.

**1. Variables.** Change a base colour to restyle everything, or a part's own variable to restyle one thing:

```css
:root {
    --np-ink: #312e81;
    --np-node-fill: #fde68a;
}
```

The base variables are in [`tokens.css`](../src/theme/tokens.css) and the parts in [`parts.css`](../src/theme/parts.css). Both sit in the `nodes` CSS layer, so your normal CSS wins without `!important`. For the dark preset, add the class `np-theme-dark` to `<html>`.

**2. Classes.** Every part has a fixed class, such as `np-node-body`. You can add your own next to it:

```ts
// app/app.config.ts
export default defineAppConfig({
    nodepen: { node: { body: 'my-node' }, wire: { line: 'my-wire' } },
})
```

**3. Components.** A component in your app replaces the layer's one of the same name. For example, `app/components/NodePenNodeLabel.vue` replaces the name in the middle of each node.
