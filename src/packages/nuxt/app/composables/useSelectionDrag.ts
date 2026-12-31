import { onScopeDispose } from 'vue'
import { getProvisionalId, getSelectionMode, rafBatcher, saveDocument, store } from '@adaptive-network/nodepen-core'
import type { SelectionMode } from '@adaptive-network/nodepen-core'

/** Listeners for a node or group: pressing selects it, and moving drags everything that is selected. */
export function useSelectionDrag(select: (mode: SelectionMode) => void) {
    const { apply, beginDrag, endDrag, toggleDragCopy } = store.getState().dispatch

    let start: { pointerId: number; x: number; y: number } | null = null

    const onPointerdown = (e: PointerEvent): void => {
        if (e.pointerType !== 'mouse' || e.button !== 0) {
            return
        }

        // Otherwise the canvas would start a region selection.
        e.stopPropagation()
        select(getSelectionMode(e))

        if (!store.getState().app.flags.isEditable) {
            return
        }

        ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
        start = { pointerId: e.pointerId, x: e.clientX, y: e.clientY }
        beginDrag()
    }

    const onPointermove = (e: PointerEvent): void => {
        if (e.pointerId !== start?.pointerId) {
            return
        }

        const { zoom } = store.getState().camera
        const dx = (e.clientX - start.x) / zoom
        const dy = (e.clientY - start.y) / zoom

        rafBatcher.schedule('node-drag', (state) => {
            state.registry.drag.dx = dx
            state.registry.drag.dy = dy

            if (!state.registry.drag.isCopyActive) {
                return
            }

            // The originals stay in place, and outlines of the copies follow the pointer.
            for (const { instanceId, position } of state.clipboard.nodes) {
                const copy = state.document.nodes[getProvisionalId(instanceId)]

                if (copy) {
                    copy.position = { x: position.x + dx, y: position.y + dy }
                }
            }
        })
    }

    const onPointerup = (e: PointerEvent): void => {
        if (e.pointerId !== start?.pointerId) {
            return
        }

        onPointermove(e)
        rafBatcher.flushSync()
        start = null

        const { dx, dy } = store.getState().registry.drag
        endDrag()

        if (dx !== 0 || dy !== 0) {
            apply(saveDocument)
        }
    }

    /** Puts everything back where it was. */
    const cancel = (): void => {
        if (!start) {
            return
        }

        start = null
        rafBatcher.cancel('node-drag')

        if (store.getState().registry.drag.isCopyActive) {
            toggleDragCopy(false)
        }

        apply((state) => {
            state.registry.drag.dx = 0
            state.registry.drag.dy = 0
        })
        endDrag()
    }

    onScopeDispose(cancel)

    return {
        pointerdown: onPointerdown,
        pointermove: onPointermove,
        pointerup: onPointerup,
        pointercancel: cancel,
    }
}
