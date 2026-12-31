import type { StoreApi, UseBoundStore } from 'zustand'
import { useStoreWithEqualityFn } from 'zustand/traditional'
import { store } from '@core/store/vanilla'
import type { NodesAppStore } from '@core/store/vanilla'

export type { NodesAppStore } from '@core/store/vanilla'

/** React's view of the store: a hook, plus `getState`, `setState` and `subscribe` for use outside render. */
export const useStore = Object.assign(
    (selector: (state: NodesAppStore) => unknown, isEqual?: (a: unknown, b: unknown) => boolean) =>
        useStoreWithEqualityFn(store, selector, isEqual),
    store
) as UseBoundStore<StoreApi<NodesAppStore>>

export const useCallbacks = () => {
    return useStore((state) => state.callbacks)
}

export const useDispatch = () => {
    return useStore((state) => state.dispatch)
}
