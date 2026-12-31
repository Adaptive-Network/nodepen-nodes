import { onScopeDispose } from 'vue'
import { store } from '@adaptive-network/nodepen-core'

type DragHandlers = {
    /** Remember here what you need to work out the next state from. */
    start: () => void
    /** The distance from where the pointer went down, in document units. */
    move: (dx: number, dy: number) => void
    /** Save here. Not called when the pointer never moved. */
    end: () => void
    /** Put everything back. */
    cancel: () => void
}

/**
 * Listeners for something that you drag inside a node, such as a slider handle.
 * The node itself stays where it is.
 */
export function usePointerDrag({ start, move, end, cancel }: DragHandlers) {
    let active: { pointerId: number; x: number; y: number; hasMoved: boolean } | null = null

    const onPointerdown = (e: PointerEvent): void => {
        if (active || e.button !== 0 || !store.getState().app.flags.isEditable) {
            return
        }

        e.stopPropagation()
        ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
        active = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, hasMoved: false }
        start()
    }

    const onPointermove = (e: PointerEvent): void => {
        if (e.pointerId !== active?.pointerId) {
            return
        }

        const [dx, dy] = [e.clientX - active.x, e.clientY - active.y]

        if (!active.hasMoved && dx === 0 && dy === 0) {
            return
        }

        const { zoom } = store.getState().camera

        active.hasMoved = true
        move(dx / zoom, dy / zoom)
    }

    const onPointerup = (e: PointerEvent): void => {
        if (e.pointerId !== active?.pointerId) {
            return
        }

        onPointermove(e)

        const { hasMoved } = active
        active = null

        if (hasMoved) {
            end()
        }
    }

    const stop = (): void => {
        if (active) {
            active = null
            cancel()
        }
    }

    onScopeDispose(stop)

    return {
        pointerdown: onPointerdown,
        pointermove: onPointermove,
        pointerup: onPointerup,
        pointercancel: stop,
    }
}
