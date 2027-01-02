import { getNodeDrawnPosition } from '../lib/nodePosition'
import { useNodesStore } from './useNodesStore'
import { useRemoteDrags } from './useRemoteDrags'

/** Where a node is drawn, also during a drag. */
export function useNodePosition(id: () => string) {
    const remoteDrags = useRemoteDrags()

    return useNodesStore(
        (state) => getNodeDrawnPosition(state, id(), remoteDrags),
        (a, b) => a?.x === b?.x && a?.y === b?.y
    )
}
