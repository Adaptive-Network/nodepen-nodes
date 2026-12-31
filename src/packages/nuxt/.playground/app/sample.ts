import { createInstance } from '@adaptive-network/nodepen-core'
import type { DataTreeStructure, Document, NodeTemplate, PortFlag } from '@adaptive-network/nodepen-core'
import templateData from '../../../../../dev/templates.json'

const templates = templateData as unknown as NodeTemplate[]

const sources = templates.filter((template) => template.name === 'Series' || template.name === 'Range From Steps')
const structures: DataTreeStructure[] = ['single', 'list', 'tree']
const flags: PortFlag[] = ['flatten', 'graft', 'simplify', 'reparameterize']

/** A grid of nodes, each wired to two in the column before it, with every wire style and port flag. */
export const createSample = (columns: number, rows: number): Document => {
    const nodes: Document['nodes'] = {}
    let previous: string[] = []

    for (let column = 0; column < columns; column++) {
        const current: string[] = []

        for (let row = 0; row < rows; row++) {
            const index = column * rows + row
            const node = createInstance(sources[index % sources.length]!)
            const inputs = Object.keys(node.inputs)
            const outputs = Object.keys(node.outputs)

            node.position = { x: 50 + column * 320, y: 50 + row * 280 }
            node.status.isVisible = index % 7 !== 3

            for (const output of outputs) {
                node.values[output] = {
                    branches: [],
                    stats: {
                        branchCount: 0,
                        branchValueCountDomain: [0, 0],
                        treeStructure: structures[index % structures.length]!,
                        valueCount: 0,
                        valueTypes: [],
                    },
                }
            }

            for (const [i, input] of inputs.slice(0, 2).entries()) {
                const source = nodes[previous[(row + i) % rows] ?? '']

                if (source) {
                    node.sources[input] = [
                        { nodeInstanceId: source.instanceId, portInstanceId: Object.keys(source.outputs)[0]! },
                    ]
                }
            }

            if (index % 5 === 1) {
                node.portConfigurations[outputs[0]!]!.flags = [flags[index % flags.length]!]
            }

            nodes[node.instanceId] = node
            current.push(node.instanceId)
        }

        previous = current
    }

    return {
        id: `sample-${columns}-${rows}`,
        version: 1,
        nodes,
        groups: {},
        clusters: {},
        meta: { name: 'Sample' },
        controls: { input: {}, output: {} },
        settings: { units: 'mm' },
    }
}
