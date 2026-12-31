# Shapes

The source of truth is `src/packages/core/types` in the NodePen checkout.

## Document

```ts
type Document = {
    id: string
    version: 1
    meta: { name: string; description?: string; language?: 'gh' | 'ghz' } // plus anything of your own
    nodes: { [nodeInstanceId: string]: DocumentNode }
    groups: { [id: string]: { label?: string; description?: string; color: string /* hex */; items: { nodes: string[] } } }
    clusters: { [clusterInstanceId: string]: DocumentCluster }
    controls: { input: Controls; output: Controls }
    settings: { units: 'mm' | 'cm' | 'm' | 'in' | 'ft' /* and more, in UNITS */ }
}

type DocumentNode = {
    instanceId: string // the same as its key in `nodes`
    templateId: string // the `guid` of a template, or 'cluster'
    internalState?: string
    position: { x: number; y: number }
    dimensions: { width: number; height: number }
    /** Where each port is, from `position`, by port id. */
    anchors: { labelDeltaX: { dx: number; dy: 0 }; [portId: string]: { dx: number; dy: number } }
    /** `isProvisional` is for a node that is still being placed. Always false in a saved document. */
    status: { isEnabled: boolean; isVisible: boolean; isProvisional: boolean }
    inputs: { [portId: string]: number } // the order, from 0
    outputs: { [portId: string]: number }
    sources: { [inputPortId: string]: { nodeInstanceId: string; portInstanceId: string }[] }
    values: { [portId: string]: DataTree }
    portConfigurations: { [portId: string]: { label: string | null; description?: string; typeName?: string; flags: PortFlag[]; access?: 'item' | 'list' | 'tree'; templateIndex?: number | null } }
    nodeConfiguration?: object // depends on the type of node
}

type PortFlag = 'graft' | 'flatten' | 'simplify' | 'reparameterize'

/**
 * `templateIndex` says which of the template's inputs or outputs the port is, from 0, or `null` for a port that the user
 * added. It is only there once a port was added to or removed from that side of the node. Without it on any port of that
 * side, `order` is the index.
 */

type Controls = {
    [id: string]: { order: number; description?: string; ref: { nodeInstanceId: string; portInstanceId: string } }
}

/** A script inside a script. Its node has the `templateId` 'cluster'. */
type DocumentCluster = {
    instanceId: string
    nodeInstanceId: string
    ref: { documentId: string; versionId: string | null /* null is the latest */ } | null
    meta: { documentName: string; documentThumbnailUrl: string; documentVersionIndex: number | null } | null
}
```

## Data tree

```ts
type DataTree = {
    branches: {
        order: number
        path: string // '{0}' or '{0;1}'
        values: { type: string; description: string; order: number; value?: string }[]
    }[]
    stats: {
        treeStructure: 'empty' | 'single' | 'list' | 'tree'
        branchCount: number
        branchValueCountDomain: [min: number, max: number]
        valueCount: number
        valueTypes: string[]
    }
}
```

`type` is one of the names in `DataTreeValueType`, such as `number`, `integer`, `boolean`, `string`, `point`, `curve` or `mesh`. `description` is the text that people see and `value` is the data. The editor reads `stats` and doesn't count again: it picks the wire style from `treeStructure`, and only reads a single value if that is `'single'`.

Two types hold something else than `value`: `reference`, an object in an attached Rhino file (`sourceFileKey` and `sourceFileGuid`), and `file` (`fileId`).

## Template

```ts
type NodeTemplate = {
    guid: string
    name: string
    nickName: string // the text on the node
    description: string
    keywords: string[]
    icon?: string // a png as base64, without `data:`
    libraryName: string
    category: string // 'Params' makes it a parameter
    subcategory: string
    isObsolete: boolean
    isHidden: boolean
    isLocked?: boolean
    inputs: PortTemplate[]
    outputs: PortTemplate[]
    toggles: { mode: 'checkbox' | 'radio'; items: { value: string; label: string }[] }[]
}

type PortTemplate = {
    __order: number // from 0
    __direction: 'input' | 'output'
    name: string
    nickName: string
    description: string
    typeName: string
    keywords: string[]
    isOptional: boolean
    access?: 'item' | 'list' | 'tree'
    defaultValue?: string
}
```

A parameter, such as "Point", is a template in the category `Params` with no inputs and outputs. The editor gives it one of each.

## Solution

What a compute server returns for a document:

```ts
type DocumentSolutionData = {
    solutionId: string // a new one for every run
    solutionModelUrl: string | null
    documentRuntimeData: {
        durationMs: number
        exceptionMessages?: string[] // any message here means that the whole run failed
    }
    nodeSolutionData: {
        [nodeInstanceId: string]: {
            nodeInstanceId: string
            nodeRuntimeData: {
                durationMs: number
                messages: { level: 'error' | 'warning' | 'info'; message: string; portInstanceId?: string }[]
            }
            /** By order: `canRemove[i]` is for port i. `canAdd[i]` is for a new port at i, so it has one more. Empty lists mean no. */
            nodeDynamicData: {
                ports: {
                    input: { canAdd: boolean[]; canRemove: boolean[] }
                    output: { canAdd: boolean[]; canRemove: boolean[] }
                }
            }
            /** The data in each input and output. */
            portSolutionData: { [portId: string]: { portInstanceId: string; dataTree: DataTree } }
        }
    }
}
```

- `messages` appear as a bubble above components, scripts, expressions, gradients and parameters. Sliders, panels and the other special nodes don't show them.
- A panel shows the data of the **output port that its wire comes from**, so fill in the outputs and not only the inputs.
- `solutionModelUrl` is the url of a JSON file with the geometry, in the display format of `@selvajs/visualization`. Rhino `.3dm` files don't work here. `src/packages/nuxt/.playground/app/model.ts` in the checkout has a small example with curves.
