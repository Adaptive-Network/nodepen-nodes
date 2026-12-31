import { onScopeDispose, shallowRef, watch } from 'vue'
import type { ShallowRef } from 'vue'
import { store } from '@adaptive-network/nodepen-core'
import type { NodesAppStore } from '@adaptive-network/nodepen-core'

// @lat: [[store#Subscriptions in Vue]]
/**
 * Reads a slice of the document store, like `useStore` in the React version.
 *
 * The store uses Immer, which replaces every object that changed, so comparing references is enough to
 * spot a change. That is why this is a `shallowRef`: deep reactivity would proxy the whole document.
 */
export function useNodesStore<T>(
    selector: (state: NodesAppStore) => T,
    isEqual: (a: T, b: T) => boolean = Object.is
): Readonly<ShallowRef<T>> {
    const value = shallowRef(selector(store.getState())) as ShallowRef<T>

    const set = (next: T): void => {
        if (!isEqual(value.value, next)) {
            value.value = next
        }
    }

    // The store changed.
    onScopeDispose(store.subscribe((state) => set(selector(state))))

    // A prop or ref used inside the selector changed.
    watch(() => selector(store.getState()), set, { flush: 'sync' })

    return value
}
