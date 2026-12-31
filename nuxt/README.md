# NodePen Nuxt layer

A Vue version of the NodePen editor. It shares its store and its theme with the React version in `../src`. It draws the grid, groups, generic nodes and wires, and you can select, move, copy, connect and delete them. Other node types are named boxes for now, and there are no menus yet.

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
<NodePenEditor v-model:document="document" :templates />
```

Every edit gives you a new document, so keep it in a `shallowRef`. Add `:editable="false"` to only select, pan and zoom.

**Undo and redo.** Your app holds the history. The editor emits `undo` and `redo` for Ctrl+Z and Ctrl+Y, and you answer by changing `document`. The playground does this in [`useHistory.ts`](.playground/app/useHistory.ts).

## Controls

| Do this | To |
| --- | --- |
| Click, Shift+click, Ctrl+click | Select a node, add it, remove it |
| Drag on the canvas | Select what is inside. From right to left, also what it touches |
| Drag a node | Move the selection. Press Alt on the way to copy it instead |
| Drag from port to port | Replace the wire. With Shift, add one. With Ctrl, remove it |
| Ctrl+A, C, V, Z, Y | Select all, copy, paste, undo, redo |
| Ctrl+G, Ctrl+Shift+G | Group, ungroup |
| Ctrl+Q | Hide or show |
| Delete, Escape | Delete, clear the selection |
| Right button drag, scroll | Pan, zoom |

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
