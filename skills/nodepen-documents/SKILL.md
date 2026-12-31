---
name: nodepen-documents
description: Creates, reads and changes NodePen documents in code, which are JSON graphs of Grasshopper nodes, wires, groups and script controls, and builds the solutions that show their results. Use when code or an AI agent has to generate a NodePen script, add or connect nodes, set a slider or panel value, delete nodes, read a graph, convert another format to NodePen, or when a compute server, in .NET or any other language, reads a document or returns a DocumentSolutionData.
---

# Work with NodePen documents

A document is plain JSON. Import its types and helpers from `@adaptive-network/nodepen-core`, which runs in the browser and on a server. The `nodepen-editor` skill explains how to install it.

The full types are in [references/shapes.md](references/shapes.md), with what a solution needs.

## The model

- A **template** describes a kind of component, such as "Series", by `guid`. A **node** is one placed instance. It names its template in `templateId` and doesn't repeat the name or the ports.
- **There is no list of wires.** A wire is an entry in the `sources` of the node that receives it, under its input port. It names the node and the output port that it comes from.
- **`values`** holds what the user typed into an input. Results are not in the document. They are in the solution.
- Ports have ids. `inputs` and `outputs` map each port id to its order. Special nodes such as sliders, panels and parameters use the fixed ids `input` and `output`. Every other node has random ids, so look them up by order.
- **A port's order isn't always its place in the template**, because users can add and remove ports on some components. To get a port's name and type, call `getNodePortTemplate(node, template, portId, 'input')`. In another language, use `templateIndex` as [references/shapes.md](references/shapes.md) explains.
- Positions are the top left corner of a node, in units that equal pixels at zoom 1. A document opens with (0, 0) near the top left of the editor, and the side panels cover about the first 320 units. Start at about x 400, y 200, and leave about 300 between columns.

## Create nodes with `createInstance`

Don't write a node by hand. Its size and the place of each port (`dimensions` and `anchors`) follow from the template, and wires are drawn wrong if they don't match. `createInstance(template)` returns a complete node. Then you set its position, its values and its sources.

```ts
import { COMPONENTS, createInstance, createSingleValue } from '@adaptive-network/nodepen-core'
import type { Document, DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'

const createDocument = (id: string, name: string): Document => ({
    id,
    version: 1,
    meta: { name },
    nodes: {},
    groups: {},
    clusters: {},
    controls: { input: {}, output: {} },
    settings: { units: 'mm' },
})

/** Finds a port id by its order, because most ids are random. */
const getPortId = (ports: Record<string, number>, index: number): string => {
    const id = Object.keys(ports).find((id) => ports[id] === index)
    if (!id) throw new Error(`No port ${index}`)
    return id
}

const connect = (from: DocumentNode, output: number, to: DocumentNode, input: number): void => {
    const inputId = getPortId(to.inputs, input)
    to.sources[inputId] = [
        ...(to.sources[inputId] ?? []),
        { nodeInstanceId: from.instanceId, portInstanceId: getPortId(from.outputs, output) },
    ]
}

export const buildExample = (templates: NodeTemplate[]): Document => {
    const document = createDocument('example', 'Example')

    const add = (guid: string, x: number, y: number): DocumentNode => {
        const template = templates.find((template) => template.guid === guid)
        if (!template) throw new Error(`No template ${guid}`)
        const node = createInstance(template)
        node.position = { x, y }
        document.nodes[node.instanceId] = node
        return node
    }

    const slider = add(COMPONENTS.GH.NUMBER_SLIDER, 400, 200)
    slider.nodeConfiguration = { min: 0, max: 20, precision: 1 }
    slider.values.input = createSingleValue('7.5', 'number')

    const panel = add(COMPONENTS.GH.PANEL, 720, 200)
    connect(slider, 0, panel, 0)

    // Show the slider in the script controls.
    document.controls.input[crypto.randomUUID()] = {
        order: 0,
        ref: { nodeInstanceId: slider.instanceId, portInstanceId: getPortId(slider.outputs, 0) },
    }

    document.groups[crypto.randomUUID()] = {
        label: 'Inputs',
        color: '#98e2c6',
        items: { nodes: [slider.instanceId] },
    }

    return document
}
```

To place any other component, find its template by `name`, or better by `guid`: names repeat, for example between old and new versions of a component. Skip templates with `isObsolete`, `isHidden` or `isLocked`. `COMPONENTS.GH` has the guids of the special ones for Grasshopper 1, and `COMPONENTS.GHZ` for Grasshopper 2. Set `meta.language` to `'ghz'` for a Grasshopper 2 document.

## Set values

| Node | Where its value is |
| --- | --- |
| Number slider | `values.input`, a number as text. Limits in `nodeConfiguration: { min, max, precision }` |
| MD slider | `values.input`, a `point` such as `'0.3,0.65,0'`. Limits in `nodeConfiguration: { mode: '2D' \| '3D', x, y, z }`, each with `min` and `max` |
| Panel | `nodeConfiguration: { textContent, multilineData }`. With a wire, it shows the wire's data instead |
| Boolean toggle | `nodeConfiguration: { value }` |
| Value list | `nodeConfiguration: { listMode, items: [{ name, expression, isSelected }] }` |
| Colour swatch | `nodeConfiguration: { r, g, b }`, 0 to 255 |
| Expression | `nodeConfiguration: { expression }` |
| Script | `nodeConfiguration: { source }` |
| An input port of any other node | `values[portId]` |

Values are data trees that hold text, even for numbers. Make them with `createSingleValue(value, type)`, `createList(values)` or `createEmptyTree()`, which also fill in the counts.

## Change a document that is on screen

The editor compares documents by identity, so make a changed copy and pass that in:

```ts
import type { Document } from '@adaptive-network/nodepen-core'

const moveNode = (document: Document, id: string, x: number, y: number): Document => {
    const node = document.nodes[id]
    if (!node) return document

    return { ...document, nodes: { ...document.nodes, [id]: { ...node, position: { x, y } } } }
}
```

From a component inside the editor, change the store instead, as `nodepen-editor` explains.

**Removing a node** takes more than deleting it, because other parts of the document refer to it:

```ts
export const removeNode = (document: Document, id: string): Document => {
    const next = structuredClone(document)
    delete next.nodes[id]

    for (const node of Object.values(next.nodes)) {
        for (const [input, sources] of Object.entries(node.sources)) {
            node.sources[input] = sources.filter((source) => source.nodeInstanceId !== id)
        }
    }

    for (const group of Object.values(next.groups)) {
        group.items.nodes = group.items.nodes.filter((nodeId) => nodeId !== id)
    }

    for (const controls of [next.controls.input, next.controls.output]) {
        for (const [key, { ref }] of Object.entries(controls)) {
            if (ref.nodeInstanceId === id) delete controls[key]
        }
    }

    for (const [key, cluster] of Object.entries(next.clusters)) {
        if (cluster.nodeInstanceId === id) delete next.clusters[key]
    }

    return next
}
```

**Adding a port or renaming one** changes the node's size. Work it out again with `getNodeDimensions(node, template)`, and merge the result into the node.

**Adding or removing a port** also needs a `templateIndex` in the `portConfigurations` of every port on that side, so that the others stay matched to the template. Give the port that you add `null`. In the editor, `dispatch.addParameter` and `dispatch.removeParameter` do all of this.

## On a server

- Don't use `store`, `tryGetTemplate` or `isLocked` there. They read the editor's state, which on a server is empty and shared by every request. Find templates in your own list.
- `getNodeTypeForTemplate(template)` says what kind of node it is, such as `number-slider`.
- In another language, write the types from [references/shapes.md](references/shapes.md). Property names are camelCase, and the keys of `nodes`, `sources` and `values` are ids, so never change their case. Keep the fields that you don't know when you write a document back.

## Check your work

Every wire must name a node and an output that exist, and an input's sources must sit under one of its own `inputs`. Broken references don't raise an error. The wire is just missing.
