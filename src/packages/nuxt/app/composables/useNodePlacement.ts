import { onScopeDispose } from 'vue'
import {
    addDocumentNode,
    createInstance,
    expireSolution,
    isLocked,
    removeDocumentNode,
    resetNodePlacement,
    store,
} from '@adaptive-network/nodepen-core'
import type { NodeTemplate } from '@adaptive-network/nodepen-core'
import { fromCentre, toWorld } from '../lib/canvas'
import type { Point } from '../lib/canvas'

/** Listeners for a button that adds a component: drag it to a place, or press Enter for the middle. */
export function useNodePlacement(template: () => NodeTemplate) {
    const { apply, clearInterface } = store.getState().dispatch

    let drag: AbortController | null = null
    /** A mouse has already placed the node by the time that its click arrives. */
    let isPlaced = false

    /** Adds a node that is not in the document yet, and returns a function that moves it. */
    const add = (centre: Point): { id: string; move: (centre: Point) => void } | null => {
        const state = store.getState()

        // Closes the library, so that you can see where the node goes.
        clearInterface()

        if (isLocked(template().guid)) {
            state.callbacks.onSelectLockedTemplate?.(state, { templateId: template().guid })
            return null
        }

        const node = createInstance(template(), state.ui.preferences)
        const { instanceId: id, dimensions: { width, height } } = node
        const getPosition = ({ x, y }: Point): Point => ({ x: x - width / 2, y: y - height / 2 })

        node.status.isProvisional = true
        node.position = getPosition(centre)

        apply((state) => {
            addDocumentNode(state, node)
            state.layout.nodePlacement = { isActive: true, activeNodeId: id, openOnEnd: [] }
        })

        return {
            id,
            move: (centre) => apply((state) => {
                const current = state.document.nodes[id]

                if (current) {
                    current.position = getPosition(centre)
                }
            }),
        }
    }

    const place = (id: string): void => apply((state) => {
        const node = state.document.nodes[id]

        resetNodePlacement(state)

        if (node) {
            node.status.isProvisional = false
            expireSolution(state)
        }
    })

    const cancel = (id: string): void => apply((state) => {
        resetNodePlacement(state)

        if (state.document.nodes[id]) {
            removeDocumentNode(state, id)
        }
    })

    const onPointerdown = (e: PointerEvent): void => {
        isPlaced = false

        // A finger scrolls the library. Its click places the node.
        if (e.button !== 0 || e.pointerType === 'touch') {
            return
        }

        isPlaced = true
        drag?.abort()

        const added = add(toWorld(fromCentre(e)))

        if (!added) {
            return
        }

        const { id, move } = added
        const controller = new AbortController()
        const { signal } = controller
        drag = controller

        const end = (finish: (id: string) => void): void => {
            controller.abort()
            finish(id)
        }

        // On the window, because the library and its buttons are gone now.
        window.addEventListener('pointermove', (e) => move(toWorld(fromCentre(e))), { signal })
        window.addEventListener('pointerup', () => end(place), { signal })
        window.addEventListener('pointercancel', () => end(cancel), { signal })
        window.addEventListener('keydown', ({ key }) => key === 'Escape' && end(cancel), { signal, capture: true })
    }

    const onClick = (): void => {
        if (isPlaced) {
            isPlaced = false
            return
        }

        const added = add(toWorld({ x: 0, y: 0 }))

        if (added) {
            place(added.id)
        }
    }

    return { pointerdown: onPointerdown, click: onClick }
}
