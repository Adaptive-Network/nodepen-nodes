import { Graph, layout } from '@dagrejs/dagre'
import type * as NodePen from '@core/types'
import { DIMENSIONS } from '@core/constants'
import { untanglePorts } from './untanglePorts'

const { GROUP_LABEL_GAP, GROUP_LABEL_HEIGHT, GROUP_PADDING } = DIMENSIONS

/** Between columns, so that wires have room to curve. */
const COLUMN_GAP = 120
/** Between nodes in a column. Leaves room for the edges and the label of a group between them. */
const ROW_GAP = GROUP_PADDING * 2 + GROUP_LABEL_HEIGHT + GROUP_LABEL_GAP

type Positions = Record<string, NodePen.DocumentNode['position']>

/**
 * Gives each group and node the smallest group around it, because dagre can only draw boxes inside boxes.
 * Groups in NodePen may also overlap. Then the node stays with the smallest one.
 */
const getParents = (groups: NodePen.Document['groups'], nodeIds: Set<string>): { groupIds: string[]; parents: Map<string, string> } => {
    const members = Object.entries(groups)
        .map(([id, { items }]) => ({ id: `group:${id}`, nodes: new Set(items.nodes.filter((nodeId) => nodeIds.has(nodeId))) }))
        .filter(({ nodes }) => nodes.size > 0)
        .sort((a, b) => a.nodes.size - b.nodes.size)

    const parents = new Map<string, string>()

    members.forEach(({ id, nodes }, i) => {
        const parent = members.slice(i + 1).find((other) => [...nodes].every((nodeId) => other.nodes.has(nodeId)))

        if (parent) {
            parents.set(id, parent.id)
        }

        for (const nodeId of nodes) {
            if (!parents.has(nodeId)) {
                parents.set(nodeId, id)
            }
        }
    })

    return { groupIds: members.map(({ id }) => id), parents }
}

/** The middle of the box around all nodes. */
const getCenter = (nodes: NodePen.DocumentNode[], positions: Positions): { x: number; y: number } => {
    const center = (axis: 'x' | 'y', size: 'width' | 'height'): number => {
        const from = Math.min(...nodes.map(({ instanceId }) => positions[instanceId][axis]))
        const to = Math.max(...nodes.map(({ instanceId, dimensions }) => positions[instanceId][axis] + dimensions[size]))

        return (from + to) / 2
    }

    return { x: center('x', 'width'), y: center('y', 'height') }
}

// @lat: [[document#Arranging]]
/**
 * Places nodes in columns from left to right, in the direction of their wires, around the same middle as before.
 * Only looks at the given nodes and the wires between them, and changes nothing itself.
 */
export const getArrangedPositions = (
    { nodes, groups }: Pick<NodePen.Document, 'nodes' | 'groups'>,
    nodeIds: string[] = Object.keys(nodes)
): Positions => {
    const included = nodeIds.flatMap((id) => nodes[id] ?? [])

    if (included.length === 0) {
        return {}
    }

    const graph = new Graph({ compound: true })
    graph.setGraph({ rankdir: 'LR', ranksep: COLUMN_GAP, nodesep: ROW_GAP })

    for (const { instanceId, dimensions } of included) {
        graph.setNode(instanceId, { width: dimensions.width, height: dimensions.height })
    }

    const { groupIds, parents } = getParents(groups ?? {}, new Set(included.map(({ instanceId }) => instanceId)))

    for (const id of groupIds) {
        graph.setNode(id, {})
    }

    for (const [id, parent] of parents) {
        graph.setParent(id, parent)
    }

    for (const { instanceId, inputs, sources } of included) {
        // From the top port down, because dagre starts from the order in which it gets the wires.
        for (const portId of Object.keys(inputs).sort((a, b) => inputs[a] - inputs[b])) {
            for (const { nodeInstanceId } of sources[portId] ?? []) {
                if (graph.hasNode(nodeInstanceId) && nodeInstanceId !== instanceId) {
                    const weight = graph.edge(nodeInstanceId, instanceId)?.weight ?? 0
                    graph.setEdge(nodeInstanceId, instanceId, { weight: weight + 1 })
                }
            }
        }
    }

    layout(graph)

    const arranged: Positions = {}
    const current: Positions = {}

    for (const { instanceId, dimensions, position } of included) {
        // Dagre gives the middle of a node, and NodePen keeps its top left corner.
        const { x, y } = graph.node(instanceId) as { x: number; y: number }
        arranged[instanceId] = { x: Math.round(x - dimensions.width / 2), y: Math.round(y - dimensions.height / 2) }
        current[instanceId] = position
    }

    untanglePorts(included, arranged, parents, ROW_GAP)

    const from = getCenter(included, arranged)
    const to = getCenter(included, current)
    // Whole steps, so that arranging twice gives the same result.
    const dx = Math.round(to.x - from.x)
    const dy = Math.round(to.y - from.y)

    return Object.fromEntries(Object.entries(arranged).map(([id, { x, y }]) => [id, { x: x + dx, y: y + dy }]))
}
