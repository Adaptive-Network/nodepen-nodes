import {
    addDocumentNode,
    createInstance,
    expireSolution,
    isLocked,
    removeDocumentNode,
    resetNodePlacement,
    store,
} from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { fromCentre, toWorld } from '../lib/canvas'
import type { Point } from '../lib/canvas'
import { getFreePlace } from '../lib/freePlace'

/** How far the pointer has to go before a press is a drag, in pixels. */
const THRESHOLD = 4

/** Listeners for a button that adds a component: drag it to a place, or click it for a free one. */
export function useNodePlacement(template: () => NodeTemplate) {
    const { apply, clearInterface } = store.getState().dispatch

    let drag: AbortController | null = null
    /** The click that follows a drag doesn't add another one. */
    let isDragged = false

    /** Adds a node that is not in the document yet, unless the component is locked. */
    const add = (getPosition: (node: DocumentNode) => Point): DocumentNode | null => {
        const state = store.getState()

        clearInterface()

        if (isLocked(template().guid)) {
            state.callbacks.onSelectLockedTemplate?.(state, { templateId: template().guid })
            return null
        }

        const node = createInstance(template(), state.ui.preferences)

        node.status.isProvisional = true
        node.position = getPosition(node)

        apply((state) => {
            addDocumentNode(state, node)
            state.layout.nodePlacement = { isActive: true, activeNodeId: node.instanceId, openOnEnd: [] }
        })

        return node
    }

    const place = (id: string): void => {
        if (!store.getState().document.nodes[id]) {
            apply(resetNodePlacement)
            return
        }

        apply((state) => {
            resetNodePlacement(state)
            state.document.nodes[id]!.status.isProvisional = false
            expireSolution(state)
        })

        const state = store.getState()
        state.callbacks.onAddNode?.(state, { nodeInstanceId: id, via: 'library' })
    }

    const cancel = (id: string): void => apply((state) => {
        resetNodePlacement(state)

        if (state.document.nodes[id]) {
            removeDocumentNode(state, id)
        }
    })

    const onPointerdown = (down: PointerEvent): void => {
        isDragged = false

        // A finger scrolls the library. Its tap places the node.
        if (down.button !== 0 || down.pointerType === 'touch') {
            return
        }

        drag?.abort()

        const library = (down.currentTarget as Element).closest('.np-library')
        const controller = new AbortController()
        const { signal } = controller
        let id: string | undefined
        drag = controller

        const getPosition = (e: PointerEvent, { width, height }: DocumentNode['dimensions']): Point => {
            const { x, y } = toWorld(fromCentre(e))

            return { x: x - width / 2, y: y - height / 2 }
        }

        const onMove = (e: PointerEvent): void => {
            if (id) {
                apply((state) => {
                    const node = state.document.nodes[id!]

                    if (node) {
                        node.position = getPosition(e, node.dimensions)
                    }
                })
            } else if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) >= THRESHOLD) {
                isDragged = true
                id = add(({ dimensions }) => getPosition(e, dimensions))?.instanceId

                if (!id) {
                    controller.abort()
                }
            }
        }

        const end = (finish: (id: string) => void): void => {
            controller.abort()

            if (id) {
                finish(id)
            }
        }

        // On the window, because the pointer leaves the button.
        window.addEventListener('pointermove', onMove, { signal })
        window.addEventListener('pointerup', ({ clientX, clientY }) => {
            // Back where it came from, which is over the canvas.
            const isReturned = !!library?.contains(document.elementFromPoint(clientX, clientY))

            end(isReturned ? cancel : place)
        }, { signal })
        window.addEventListener('pointercancel', () => end(cancel), { signal })
        window.addEventListener('keydown', ({ key }) => key === 'Escape' && end(cancel), { signal, capture: true })
    }

    const onClick = ({ detail }: MouseEvent): void => {
        // The second click of a double click doesn't add a second one.
        if (isDragged || detail > 1) {
            return
        }

        const node = add(({ dimensions }) => getFreePlace(dimensions))

        if (node) {
            place(node.instanceId)
        }
    }

    return { pointerdown: onPointerdown, click: onClick }
}
