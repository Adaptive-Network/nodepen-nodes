# NodePen Nuxt layer

A Vue version of the NodePen editor. It shares its store and its theme with the React version in `../src`. It draws the grid, groups, wires and all 14 node types, and you can add, move, copy, connect, edit and delete them. It does not have the 3D view or other people's cursors yet.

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

**Added ports.** The editor emits `port-added` and `port-removed` with the node, the direction and the index. A new port has no name yet, so ask your compute server for it.

**Things only your app can show.** The menus emit `edit-script`, `edit-cluster` and `view-cluster`, and the search box emits `select-locked-template` when someone picks a locked component. Pass a `pick-file` function to let people choose a file for a File Path parameter:

```vue
<NodePenEditor v-model:document="document" :templates :pick-file="chooseFile" @edit-script="openScript" />
```

## Controls

| Do this | To |
| --- | --- |
| Click, Shift+click, Ctrl+click | Select a node, add it, remove it |
| Drag on the canvas | Select what is inside. From right to left, also what it touches |
| Drag a node | Move the selection. Press Alt on the way to copy it instead |
| Drag an edge of a panel, slider or parameter | Resize it |
| Drag a slider handle, or a point in a graph | Change the value |
| Click a toggle | Switch it |
| Right-click a node, a port, a group or the canvas | Open its menu |
| Double-click the canvas | Search for a component to add. `0<5<10` adds a slider and `"text` adds a panel |
| Double-click a slider, graph, expression or colour | Change its settings |
| Click a value list | Choose an option |
| Double-click a wire | Add a relay to it |
| Hold the pointer over a port or a node's name | See what it is, and its data |
| Double-click a panel | Type in it. Enter or Escape saves, Shift+Enter starts a new line |
| Click + or - beside a port, zoomed in | Add or remove a port, if the solution says you can |
| Drag from port to port | Replace the wire. With Shift, add one. With Ctrl, remove it |
| Ctrl+A, C, V, Z, Y | Select all, copy, paste, undo, redo |
| Ctrl+G, Ctrl+Shift+G | Group, ungroup |
| Ctrl+Q | Hide or show |
| Delete, Escape | Delete, clear the selection |
| Right button drag, scroll | Pan, zoom |

## Theme it

There are three ways, and each works without the others.

**1. Variables.** Change a base colour to restyle everything, or a part's own variable to restyle one thing. Each node also has its type on it, so you can restyle one type:

```css
:root {
    --np-ink: #312e81;
    --np-node-fill: #fde68a;
}

[data-node-type='panel'] {
    --np-node-fill: #fef9c3;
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

**3. Components.** A component in your app replaces the layer's one of the same name. For example, `app/components/NodePenNodeLabel.vue` replaces the name in the middle of each node, and `NodePenPanel.vue` replaces every panel. A node type gets the props `node` and, where it needs one, `template`.

**Menus and dialogs.** These are built on [UI SDK](https://github.com/vercel-labs/ui), which handles focus, the arrow keys and Escape. They are themed in the same three ways, with the parts `menu`, `search`, `dialog`, `field`, `color`, `gradient` and `tooltip`. To open one from your own component inside the editor, set `useNodesPopup()`:

```ts
const popup = useNodesPopup()
popup.value = { type: 'form', form: 'color', id: node.instanceId }
```
