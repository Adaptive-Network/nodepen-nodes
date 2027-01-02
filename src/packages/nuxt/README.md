# NodePen Nuxt layer

A Vue version of the NodePen editor. It shares its store and its theme with the React version in [`../react`](../react), through [`../core`](../core). It draws the grid, groups, wires and all 14 node types, and you can add, move, copy, connect, edit and delete them. It also has the side panels, the 3D view, and shows what other people are doing.

The React version's home bar, profile button, agent panel and tests panel are not in this layer. The document's name is in the Info panel, and you can add panels of your own.

How data flows in and out of the editor, and how to run scripts, is in the [main README](../../../README.md#how-the-editor-works).

## Run the playground

```sh
# in the repo root
npm install
npm run build       # the layer uses the built core
npm run dev:nuxt
```

## Use it in an app

Set up [the registry](../../../README.md#install) first, then:

```sh
npm install @adaptive-network/nodepen-nuxt @adaptive-network/nodepen-core
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({ extends: ['@adaptive-network/nodepen-nuxt'] })
```

```vue
<NodePenEditor v-model:document="document" :templates />
```

Every edit gives you a new document, so keep it in a `shallowRef`. Add `:editable="false"` to only select, pan and zoom.

If a coding agent does this for you, give it the [skills](../../../README.md#skills-for-your-coding-agent) first.

**Undo and redo.** Your app holds the history. The editor emits `undo` and `redo` for Ctrl+Z and Ctrl+Y, and you answer by changing `document`. The playground does this in [`useHistory.ts`](.playground/app/useHistory.ts).

**Added ports.** The editor emits `port-added` and `port-removed` with the node, the direction and the index. A new port has no name yet, so ask your compute server for it. Set `label`, `description` and `typeName` in its `portConfigurations` entry, and leave `templateIndex` as it is.

**Things only your app can show.** The menus emit `edit-script`, `edit-cluster` and `view-cluster`, and the search box emits `select-locked-template` when someone picks a locked component. Pass a `pick-file` function to let people choose a file for a File Path parameter:

```vue
<NodePenEditor v-model:document="document" :templates :pick-file="chooseFile" @edit-script="openScript" />
```

**The side panels.** `panels` says which ones to show. This is the default, and `:panels="[]"` leaves only the canvas:

```vue
<NodePenEditor v-model:document="document" :templates :panels="['info', 'controls', 'library', 'people']" @run="launch">
    <template #panels>
        <NodePenSidePanel v-model:open="isTestsOpen" label="Tests" :icon="iconPath">…</NodePenSidePanel>
    </template>
</NodePenEditor>
```

- `info` has the name and description of the document, or of the group you select.
- `controls` lists the ports that people added to the inputs or outputs of the script. "Launch script" is only there if you listen to `run`. Set `:controls-editable="true"` beside `:editable="false"` to let people change these values and nothing else.
- `library` is the sidebar with all components, by Grasshopper tab and plugin. It collapses to a button, and starts that way when the editor is narrower than 720px. `--np-library-width` sets its width.
- `people` shows who else is in `presence.sessions`.

`icon` is the `d` of an SVG path that fits a 24 by 24 box.

**Point things out.** `highlights` outlines nodes, ports and wires. It changes neither the document nor the selection, and also works with `:editable="false"`:

```ts
const highlights: NodeHighlight[] = [
    { nodeId, tone: 'success' }, // info, success, warning or error
    { nodeId, portId, tone: 'warning' }, // one input or output
    { nodeId, portId, source: { nodeId: from, portId: output } }, // the wire into that input
]
```

To bring nodes into view, call `store.getState().dispatch.revealNodes([nodeId])` from `@adaptive-network/nodepen-core`.

**Your own components over the canvas.** Put them in the `overlay` slot. `NodePenNodeAnchor` keeps one at a node, or at a port with `port-id`:

```vue
<NodePenEditor v-model:document="document" :templates :highlights>
    <template #overlay>
        <NodePenNodeAnchor :node-id placement="top-right"><button>3 comments</button></NodePenNodeAnchor>
        <NodePenInstructions :instructions :initial-node-ids @close="isOpen = false" />
    </template>
</NodePenEditor>
```

In a component inside the editor, `useNodeReference(() => ({ nodeId, portId }))` gives you the position of a node or port in the document (`world`), its position in pixels from the corner of the editor (`screen`), and `getElement()`.

**Instructions instead of videos.** `NodePenInstructions` shows a pointer that demonstrates each instruction on the user's own canvas, without changing the script. The next one comes once the user has done it, or presses **Next**, which does it for them and saves it in the document:

```ts
const instructions: Instruction[] = [
    { id: '1', type: 'add', node: { id: 'new', templateId } },
    { id: '2', type: 'click', node: { id: sliderId, templateId: sliderTemplateId }, port: { direction: 'output', index: 0 } },
    { id: '3', type: 'connect', from: { id: sliderId, templateId: sliderTemplateId, index: 0 }, to: { id: 'new', templateId, index: 1 } },
]
```

An `add` shows how to drag the component out of the sidebar. With `via: 'search'`, it shows how to double-click the canvas and search for it. Either way counts as done. The editor's `node-added` event tells which one someone used.

Ports go by their place, from 0. `initialNodeIds` are the nodes that the script started with. Add `text` to use your own words. `getInstructionsBetween(before, after)` from the core package makes instructions out of two documents, so you can record them while someone edits.

**The 3D view.** It draws `solution.solutionModelUrl` and the Rhino files in `attachments.reference_model`, which is an object with a url per name. People can pick geometry from those files for a parameter. The upload button emits `attach-models`: let people choose a file there, then add it to `attachments`. Three.js loads after the canvas, and `:model-view="false"` leaves it out. To read Rhino files, the browser downloads `rhino3dm` from `cdn.jsdelivr.net`, so allow that host if your app has a content security policy.

**Other people.** The editor emits `activity` with the user's cursor, camera, selection, unfinished wires and drags, at most once per frame. Send it to your server, and pass what the others sent back in as `presence`, by session id:

```vue
<NodePenEditor
    v-model:document="document"
    :templates
    :presence="{ sessionId, sessions, cursors, cameras, selection, selectionRegions, wires, drag }"
    @activity="send"
/>
```

`presence.drag` is by node first and then by session. Every other field is by session. Leave out what you don't have. The playground makes up two people in [`people.ts`](.playground/app/people.ts).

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
| Drag a component out of the sidebar, or click it | Add it where you let go, or at a free place. Escape cancels, and so does letting go over the sidebar |
| Right-click a port, Add to inputs or outputs | Put it in the script controls |
| Click a value list | Choose an option |
| Double-click a wire | Add a relay to it |
| Hold the pointer over a port or a node's name | See what it is, and its data |
| Double-click a panel | Type in it. Enter or Escape saves, Shift+Enter starts a new line |
| Click + or - beside a port, zoomed in | Add or remove a port, if the solution says you can |
| Drag from port to port | Replace the wire. With Shift, add one. With Ctrl, remove it |
| Ctrl+A, C, V, Z, Y | Select all, copy, paste, undo, redo |
| Ctrl+G, Ctrl+Shift+G | Group, ungroup |
| Ctrl+Q | Hide or show |
| Right-click the canvas, Arrange all | Lay the nodes out from left to right along their wires. With two or more selected, only those |
| Delete, Escape | Delete, clear the selection |
| Right button drag, scroll | Pan, zoom |
| Click the small 3D view | Open it. Drag its left edge to resize it |
| Right-click a geometry parameter, Pick geometry | Choose objects from the attached Rhino files |

**Your own button.** To arrange from a button in your app, call `store.getState().dispatch.arrangeNodes()` from `@adaptive-network/nodepen-core`. The result arrives as `update:document`, like any other edit.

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

The base variables are in [`tokens.css`](../core/theme/tokens.css) and the parts in [`parts.css`](../core/theme/parts.css) and [`popups.css`](../core/theme/popups.css). A radius needs a unit, such as `12px`, and node corners look best up to about `20px`, because ports stay where they are. The variables sit in the `nodes` CSS layer, so your normal CSS wins without `!important`. For the dark preset, add the class `np-theme-dark` to `<html>`.

**Fonts.** The editor uses three fonts, and each can be any font that your page has loaded:

```css
@import '@fontsource-variable/inter';

:root {
    --np-font-sans: 'Inter Variable', sans-serif; /* menus, dialogs and small values */
    --np-font-panel: 'Inter Variable', sans-serif; /* node names, panels and side panels */
    --np-font-panel-weight: 600; /* 800 unless you change it */
    --np-font-mono: 'JetBrains Mono', monospace; /* port names and data */
}
```

Nodes keep their size in every font. Where a wide font has too little room, the text on a node gets smaller. [Nuxt Fonts](https://fonts.nuxt.com) does not look inside `--np-*` variables unless you set `fonts: { processCSSVariables: true }`.

**2. Classes.** Every part has a fixed class, such as `np-node-body`. You can add your own next to it:

```ts
// app/app.config.ts
export default defineAppConfig({
    nodepen: { node: { body: 'my-node' }, wire: { line: 'my-wire' } },
})
```

**3. Components.** A component in your app replaces the layer's one of the same name. For example, `app/components/NodePenNodeLabel.vue` replaces the name in the middle of each node, and `NodePenPanel.vue` replaces every panel. Put it directly in `app/components`, even though the layer keeps its own in folders: in your app, Nuxt adds a folder's name to the component's. A node type gets the props `node` and, where it needs one, `template`.

**Which part is which.** The first word after `np-` is the part's group and the rest is the part, so `np-node-body` is `node: { body: '…' }`. A group's own class, such as `np-model`, is `root`.

| Group | What it is | Some of its variables |
| --- | --- | --- |
| `editor`, `region` | The canvas, the selection rectangle | `--np-canvas-fill` |
| `node`, `wire` | Nodes and wires | `--np-node-fill`, `--np-node-radius`, `--np-node-label-radius`, `--np-wire-stroke` |
| `control`, `group` | The boxes inside nodes, such as a slider's value, and groups | `--np-control-radius`, `--np-group-radius` |
| `panels`, `sidebar` | The side panels: where they are, and what is in them | `--np-sidebar-fill` |
| `library`, `people` | The components and the list of people. They take the colours of `sidebar` | `--np-library-width`, `--np-people-text` |
| `presence` | Other people's cursors and selections | `--np-presence-cursor-stroke`, `--np-presence-strength` |
| `highlight` | The outlines of `highlights` | `--np-highlight-info`, `--np-highlight-success`, `--np-highlight-warning`, `--np-highlight-error` |
| `overlay`, `instructions` | Your own components over the canvas, and the demonstrations | `--np-instructions-fill`, `--np-instructions-stroke`, `--np-instructions-radius` |
| `model` | The 3D view | `--np-model-stroke`, `--np-model-radius`, `--np-model-inset` |

Each person's colour comes from `presence.sessions`. The 3D view takes its line colour from `--np-ink` and follows it when the class, style or `data-theme` of `<html>` changes.

**Menus and dialogs.** These are built on [UI SDK](https://github.com/vercel-labs/ui), which handles focus, the arrow keys and Escape. The React version uses the same ones. They are themed in the same three ways, with the parts `menu`, `search`, `dialog`, `field`, `color`, `gradient` and `tooltip`. To open one from your own component inside the editor, set `useNodesPopup()`:

```ts
const popup = useNodesPopup()
popup.value = { type: 'form', form: 'color', id: node.instanceId }
```

## Credit

NodePen was created by [Chuck Driesler](https://github.com/cdriesler). This package is part of [an overhaul](https://github.com/Adaptive-Network/nodepen-nodes#where-this-comes-from) of the structure of the original, [nodepen/nodes](https://github.com/nodepen/nodes), and isn't intended to be merged into it any time soon. MIT licensed.
