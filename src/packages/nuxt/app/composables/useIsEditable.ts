import { useNodesStore } from './useNodesStore'

export function useIsEditable() {
    return useNodesStore((state) => !!state.app.flags.isEditable)
}
