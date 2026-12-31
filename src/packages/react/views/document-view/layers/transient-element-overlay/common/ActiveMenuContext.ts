import { createContext, useCallback, useContext } from 'react'
import { useDispatch, useStore } from '$'
import type { ContextMenu } from '@adaptive-network/nodepen-core'

/** The entry in `registry.contextMenus` that is being drawn, for whatever is inside it. */
export const ActiveMenuContext = createContext<{ key: string; menu: ContextMenu } | null>(null)

// @lat: [[popups#Menus in React]]
/** Closes the menu around this, but not one that has already taken its place. */
export const useCloseMenu = (): (() => void) => {
    const active = useContext(ActiveMenuContext)

    const { apply } = useDispatch()

    return useCallback(() => {
        if (!active || useStore.getState().registry.contextMenus[active.key] !== active.menu) {
            return
        }

        apply((state) => {
            delete state.registry.contextMenus[active.key]
        })
    }, [apply, active])
}
