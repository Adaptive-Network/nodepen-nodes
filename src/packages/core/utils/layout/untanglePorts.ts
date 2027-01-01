import type * as NodePen from '@core/types'

/** Keeps a graph that never settles from looping. */
const MAX_PASSES = 24

type Positions = Record<string, NodePen.DocumentNode['position']>

/**
 * Swaps nodes in a column when that makes their wires straighter, such as sliders that feed one component
 * in another order than its ports. Dagre can't do this, because to dagre every wire ends in the middle of a node.
 *
 * Changes `positions`. Nodes only trade places within the same parent, and never leave the space that dagre gave them.
 */
export const untanglePorts = (
    nodes: NodePen.DocumentNode[],
    positions: Positions,
    parents: Map<string, string>,
    rowGap: number
): void => {
    /** For each node, its wires: how far down they start, and where they end. */
    const wires = new Map<string, { dy: number; otherId: string; otherDy: number }[]>(nodes.map(({ instanceId }) => [instanceId, []]))
    const byId = new Map(nodes.map((node) => [node.instanceId, node]))
    const getDy = (node: NodePen.DocumentNode, portId: string): number => node.anchors[portId]?.dy ?? node.dimensions.height / 2

    for (const node of nodes) {
        for (const [portId, sources] of Object.entries(node.sources)) {
            for (const { nodeInstanceId, portInstanceId } of sources) {
                const source = byId.get(nodeInstanceId)

                if (source && source !== node) {
                    const [dy, otherDy] = [getDy(node, portId), getDy(source, portInstanceId)]
                    wires.get(node.instanceId)!.push({ dy, otherId: nodeInstanceId, otherDy })
                    wires.get(nodeInstanceId)!.push({ dy: otherDy, otherId: node.instanceId, otherDy: dy })
                }
            }
        }
    }

    // Squared, so that two wires that cross always cost more than the same two side by side.
    const getCost = (id: string, y: number): number =>
        wires.get(id)!.reduce((sum, { dy, otherId, otherDy }) => sum + (y + dy - positions[otherId].y - otherDy) ** 2, 0)

    const columns = new Map<number, NodePen.DocumentNode[]>()

    for (const node of nodes) {
        // Dagre lines up the middles of a column. Half a unit may be lost to rounding.
        const x = Math.round((positions[node.instanceId].x + node.dimensions.width / 2) / 2)
        columns.set(x, [...(columns.get(x) ?? []), node])
    }

    for (const column of columns.values()) {
        column.sort((a, b) => positions[a.instanceId].y - positions[b.instanceId].y)
    }

    for (let pass = 0, isSettled = false; pass < MAX_PASSES && !isSettled; pass++) {
        isSettled = true

        for (const column of columns.values()) {
            for (let i = 0; i < column.length - 1; i++) {
                for (let j = i + 1; j < column.length; j++) {
                    const [upper, lower] = [column[i], column[j]]
                    const [a, b] = [upper.instanceId, lower.instanceId]
                    const gap = positions[b].y - positions[a].y - upper.dimensions.height

                    // Nodes of one height fill exactly each other's place. Others could touch what is between them, such as a group.
                    const isFree = upper.dimensions.height === lower.dimensions.height || (j === i + 1 && gap <= rowGap + 1)

                    if (!isFree || parents.get(a) !== parents.get(b)) {
                        continue
                    }

                    const lowerY = positions[a].y
                    const upperY = positions[b].y + lower.dimensions.height - upper.dimensions.height

                    if (getCost(a, upperY) + getCost(b, lowerY) < getCost(a, positions[a].y) + getCost(b, positions[b].y) - 1) {
                        positions[a].y = upperY
                        positions[b].y = lowerY
                        column[i] = lower
                        column[j] = upper
                        isSettled = false
                    }
                }
            }
        }
    }
}
