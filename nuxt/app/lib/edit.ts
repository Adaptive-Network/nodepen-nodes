import { expireSolution, saveDocument, store } from '@nodepen/nodes/core'
import type { DocumentGroup, DocumentNode, NodesAppState } from '@nodepen/nodes/core'

/** Changes a node, then saves and asks for a new solution. */
export const editNode = (id: string, change: (node: DocumentNode, state: NodesAppState) => void): void => {
    store.getState().dispatch.apply((state) => {
        const node = state.document.nodes[id]

        if (node) {
            change(node, state)
            expireSolution(state)
        }
    })
}

/** Changes a group, then saves. Groups don't change the solution. */
export const editGroup = (id: string, change: (group: DocumentGroup, state: NodesAppState) => void): void => {
    store.getState().dispatch.apply((state) => {
        const group = state.document.groups[id]

        if (group) {
            change(group, state)
            saveDocument(state)
        }
    })
}
