import type { NodesAppState } from '@adaptive-network/nodepen-core'
import type { Point } from './canvas'

/** Where a node is drawn. During a drag, the document keeps the old position until the pointer is released. */
export const getNodeDrawnPosition = (
    { document, registry: { drag } }: NodesAppState,
    id: string,
    remoteDrags: ReadonlyMap<string, Point>
): Point | undefined => {
    const position = document.nodes[id]?.position

    if (position && drag.isActive && !drag.isCopyActive && drag.includedNodeIds[id]) {
        return { x: position.x + drag.dx, y: position.y + drag.dy }
    }

    return position && (remoteDrags.get(id) ?? position)
}
