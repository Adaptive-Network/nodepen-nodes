# NodePen core

What every version of the NodePen editor shares: the store, document types, layout maths, theme and 3D view. It has no React or Vue in it. The [React](../react) and [Nuxt](../nuxt) packages are built on it.

How data flows in and out of the editor, and how to run scripts, is in the [main README](../../../README.md#how-the-editor-works).

You only need to install it yourself to work with documents in code, or to build another version of the editor. If your app also has `nodepen-react` or `nodepen-nuxt`, use the same version of all of them, because two cores would mean two stores.

| Import | What it has |
| --- | --- |
| `@adaptive-network/nodepen-core` | The store, helpers such as `createInstance`, and all types |
| `@adaptive-network/nodepen-core/types` | Only the types |
| `@adaptive-network/nodepen-core/model` | The 3D view. It brings in three.js, so load it when you need it |
| `@adaptive-network/nodepen-core/theme.css` | The theme's variables, parts and fonts |

See [Install](../../../README.md#install) for the registry.

## Work with a document in code

This runs in the browser and on a server. `createInstance` gives a node the right size and ports for its template:

```ts
import { createInstance } from '@adaptive-network/nodepen-core'
import type { Document, NodeTemplate } from '@adaptive-network/nodepen-core'

const addNode = (document: Document, template: NodeTemplate, x: number, y: number): Document => {
    const node = createInstance(template)
    node.position = { x, y }

    return { ...document, nodes: { ...document.nodes, [node.instanceId]: node } }
}
```

`getArrangedPositions(document)` lays the nodes out from left to right along their wires, and returns a position for each.

The types are in [`types`](types), starting from [`Document.ts`](types/Document.ts).

## Work on this package

Run `npm run build` in the repo root after a change, because React and Nuxt use the built core. Nothing in here may import React or Vue. `npm run check:core` checks that for React.

## Credit

NodePen was created by [Chuck Driesler](https://github.com/cdriesler). This package is part of [an overhaul](https://github.com/Adaptive-Network/nodepen-nodes#where-this-comes-from) of the structure of the original, [nodepen/nodes](https://github.com/nodepen/nodes), and isn't intended to be merged into it any time soon. MIT licensed.
