import type { NodesAppState } from '../state'
import { getNodesIncludedInDrag } from './getNodesIncludedInDrag'

/** The selected nodes, or all of them when fewer than two are selected. Leaves out nodes that are still being placed. */
export const getNodesToArrange = (state: Pick<NodesAppState, 'document' | 'registry'>): string[] => {
    const nodes = Object.values(state.document.nodes).filter(({ status }) => !status.isProvisional)
    const selection = new Set(getNodesIncludedInDrag(state))
    const selected = nodes.filter(({ instanceId }) => selection.has(instanceId))

    return (selected.length > 1 ? selected : nodes).map(({ instanceId }) => instanceId)
}
