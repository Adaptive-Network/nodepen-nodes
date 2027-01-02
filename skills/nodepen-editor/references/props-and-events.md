# Props, events and slots of `<NodePenEditor>`

The source of truth is `src/packages/nuxt/app/components/NodePenEditor.vue` in the NodePen checkout, which has a comment on each of these. Read it if something here doesn't match.

## Props

| Prop | Type | What it does |
| --- | --- | --- |
| `document` | `Document` | Required. Use `v-model:document`, or `update:document` if you keep a history |
| `templates` | `NodeTemplate[]` | Required. The components that exist |
| `solution` | `DocumentSolutionData \| null` | The results. `null` marks the last ones as out of date |
| `editable` | `boolean`, default `true` | `false` only allows selecting, panning and zooming |
| `controlsEditable` | `boolean`, follows `editable` | With `:editable="false" :controls-editable="true"`, people can change the script controls and nothing else |
| `panels` | `('info' \| 'controls' \| 'library' \| 'people')[]`, default all | `[]` leaves only the canvas |
| `modelView` | `boolean`, default `true` | `false` leaves out the 3D view, and three.js never loads |
| `attachments` | `DocumentAttachments` | Rhino files to show: `{ reference_model: { 'name': url } }` |
| `presence` | `Partial<DocumentPresence>` | What other people are doing |
| `preferences` | `Partial<DocumentPreferences>` | `componentLabels: 'icons' \| 'names'`, `parameterLabels: 'nickname' \| 'fullname'`, `parameterTypeIcons: boolean` |
| `highlights` | `NodeHighlight[]` | Outlines `{ nodeId, portId?, source?, tone? }`. `portId` marks one port, and `source: { nodeId, portId }` the wire into that input. `tone` is `info`, `success`, `warning` or `error`. Changes neither the document nor the selection |
| `pickFile` | `(parameter) => Promise<{ fileId, name } \| null>` | Lets people choose a file for a File Path parameter. Without it, the menu doesn't offer that |

Boolean props that default to `true` must be turned off with a binding: `:model-view="false"`.

## Events

| Event | Payload | What the app does |
| --- | --- | --- |
| `update:document` | `Document` | Keeps it |
| `undo`, `redo` | none | Changes `document` |
| `port-added`, `port-removed` | `{ nodeInstanceId, portDirection, portIndex }` | Asks the compute server for the name of the new port, and updates the document: set `label`, `description` and `typeName` in the port's configuration, and keep the rest, such as `templateIndex`. The document with the new port arrives through `update:document` |
| `node-added` | `{ nodeInstanceId, via }` | Optional. `via` is `library` or `search`. Comes before its `update:document` |
| `edit-script` | `{ nodeInstanceId }` | Opens a code editor. The code is in the node's `nodeConfiguration.source` |
| `edit-cluster`, `view-cluster` | `{ clusterInstanceId }` | Opens the document in `document.clusters[id].ref` |
| `select-locked-template` | `{ templateId }` | Explains why the component is locked |
| `attach-models` | none | Lets people choose a file, uploads it, and adds its url to `attachments` |
| `run` | none | Runs the script. The "Launch script" button only exists if you listen to this |
| `activity` | `NodePenActivity` | Sends it to the other people |

The + and - buttons beside a port only show if the solution allows it, in `nodeDynamicData.ports` of that node.

## Your own side panel

Put it in the `panels` slot. `icon` is the `d` of an SVG path in a 24 by 24 box.

```vue
<NodePenEditor v-model:document="document" :templates>
    <template #panels>
        <NodePenSidePanel v-model:open="isOpen" label="Selection" icon="M4 6h16M4 12h16M4 18h16">
            <SelectionPanel />
        </NodePenSidePanel>
    </template>
</NodePenEditor>
```

A component inside the editor can read its state and change the document. Read with `useNodesStore`, which is auto-imported and gives a `shallowRef` of the part that you select. Change with `dispatch.apply`, where you can edit `state` in place:

```vue
<!-- app/components/SelectionPanel.vue -->
<script setup lang="ts">
import { expireSolution, store } from '@adaptive-network/nodepen-core'

const selected = useNodesStore((state) => state.registry.selection.nodes)

const disable = () => {
    store.getState().dispatch.apply((state) => {
        for (const id of state.registry.selection.nodes) {
            const node = state.document.nodes[id]
            if (node) node.status.isEnabled = false
        }
        expireSolution(state)
    })
}
</script>

<template>
    <p>{{ selected.length }} selected</p>
    <button type="button" :disabled="selected.length === 0" @click="disable">Disable</button>
</template>
```

End every change with one of these, inside `apply`. Without one, the app doesn't hear about the edit, and can lose it when `document` next changes:

- `expireSolution(state)` if the results can change. It also saves.
- `saveDocument(state)` if they can't, such as for a position or a group.

Never write to `store.getState().document` outside `apply`, and don't use a selector that builds a new array or object each time without passing an equality function as the second argument.

To open one of the editor's own menus or dialogs, use `useNodesPopup()`. It only works in a component inside the editor:

```ts
const popup = useNodesPopup()
popup.value = { type: 'form', form: 'number-slider', id: nodeId }
```

The forms are `color`, `expression`, `gradient`, `graph-mapper`, `md-slider`, `number-slider` and `value-list`.

## Over the canvas

The `overlay` slot draws your components over the canvas. These work in it:

- `<NodePenNodeAnchor :node-id :port-id placement="top-right">` keeps its content at a node or port. `placement="cover"` makes it as large as the node.
- `<NodePenInstructions :instructions :initial-node-ids :start-at @progress @finish @close>` demonstrates each `Instruction` with a pointer until the user has done it. Its "Next" button does it for them, and that is a normal edit of the document. The type is in `src/packages/core/types/Instruction.ts`. An `add` with `via: 'search'` shows a double click on the canvas instead of a drag from the sidebar. Make instructions from two documents with `getInstructionsBetween(before, after)`.

`useNodeReference(() => ({ nodeId, portId }))` is null without such a node. Otherwise it has `world` (in the document), `screen` (pixels from the editor's corner) and `getElement()`. Use it instead of `querySelector` and `getBoundingClientRect`.

To bring nodes into view, call `store.getState().dispatch.revealNodes([nodeId])`.

## The 3D view

It draws `solution.solutionModelUrl` and the files in `attachments.reference_model`. To read Rhino files, the browser downloads `rhino3dm` from `cdn.jsdelivr.net`. If the app has a content security policy, allow that host.

## Other people

`activity` fires at most once per frame, with your own user's `cursor`, `camera`, `selection`, `selectionRegion`, `wires` and `drag`. Send it over your WebSocket, and build `presence` from what the others send.

The names don't match one to one. For most fields, `presence` has the plural, by session id:

```ts
import type { DocumentPresence } from '@adaptive-network/nodepen-core'

const presence: Partial<DocumentPresence> = {
    sessionId: 'me',
    sessions: {
        me: { userId: 'u1', name: 'You', color: '#98e2c6', kind: 'user', status: 'idle' },
        jo: { userId: 'u2', name: 'Jo', color: '#79d3f6', kind: 'user', status: 'idle' },
    },
    cursors: { jo: { x: 600, y: 350 } },
    selection: { jo: ['node-id'] },
    // `drag` is the exception: by node first, and then by session.
    drag: { 'node-id': { jo: { x: 420, y: 200, isFinal: false } } },
}
```

Leave out what you don't have. Presence doesn't carry edits: send documents separately, and send the document before or right after the `drag` with `isFinal: true`.
