import { createStore } from 'zustand/vanilla'
import type { StoreApi } from 'zustand/vanilla'
import { immer } from 'zustand/middleware/immer'
import { setAutoFreeze } from 'immer'
import { initialState } from './state'
import type { NodesAppState } from './state'
import { createDispatch } from './dispatch'
import type { NodesAppDispatch } from './dispatch'

export type NodesAppStore = NodesAppState & NodesAppDispatch

setAutoFreeze(false)

// @lat: [[store#Store]]
/** The document store, with no framework attached. React reads it through `useStore` in `./store`. */
export const store = createStore<NodesAppStore, [['zustand/immer', never]]>(
    immer((set, get) => ({
        ...initialState,
        ...createDispatch(set as any, get as any),
    }))
) as StoreApi<NodesAppStore>
