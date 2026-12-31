import { onScopeDispose } from 'vue'

/** Listens on the whole page. Only for components inside `ClientOnly`, because a server has no `document`. */
export function useDocumentEvent<K extends keyof DocumentEventMap>(name: K, listener: (e: DocumentEventMap[K]) => void) {
    document.addEventListener(name, listener)
    onScopeDispose(() => document.removeEventListener(name, listener))
}
