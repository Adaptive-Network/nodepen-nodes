import { useNodesStore } from './useNodesStore'
import { useRemoteDrags } from './useRemoteDrags'

/** Where a node is drawn. During a drag, the document keeps the old position until the pointer is released. */
export function useNodePosition(id: () => string) {
    const remoteDrags = useRemoteDrags()

    return useNodesStore(
        ({ document, registry: { drag } }) => {
            const position = document.nodes[id()]?.position

            if (position && drag.isActive && !drag.isCopyActive && drag.includedNodeIds[id()]) {
                return { x: position.x + drag.dx, y: position.y + drag.dy }
            }

            return position && (remoteDrags.get(id()) ?? position)
        },
        (a, b) => a?.x === b?.x && a?.y === b?.y
    )
}
