import { expireSolution, saveDocument, store } from '@adaptive-network/nodepen-core'
import type { DocumentGroup, DocumentNode, NodesAppState } from '@adaptive-network/nodepen-core'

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

/** Asks the app for a file, and puts it in a File Path parameter. */
export const pickFile = async (nodeInstanceId: string, portInstanceId: string): Promise<void> => {
    try {
        const state = store.getState()
        const file = await state.callbacks.onPickFile?.(state, { nodeInstanceId, portInstanceId })

        if (file) {
            state.dispatch.setFileValue(nodeInstanceId, portInstanceId, file)
        }
    } catch (error) {
        console.warn('NodePen: could not pick a file.', error)
    }
}
