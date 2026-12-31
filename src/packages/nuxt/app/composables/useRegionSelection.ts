import { getSelectionMode, rafBatcher, store } from '@adaptive-network/nodepen-core'
import { fromCentre, toWorld } from '../lib/canvas'
import type { Point } from '../lib/canvas'

/** How far the pointer moves, in pixels, before a press on the canvas becomes a region. */
const THRESHOLD = 15

/** Listeners for the canvas: a press clears the selection, and a drag selects the nodes in a rectangle. */
export function useRegionSelection() {
    const { apply, clearInterface, clearSelection, commitRegionSelection } = store.getState().dispatch

    let start: { pointerId: number; screen: Point; world: Point } | null = null

    const isActive = (): boolean => store.getState().registry.selection.region.isActive

    const onPointerdown = (e: PointerEvent): void => {
        clearInterface()

        if (e.pointerType !== 'mouse' || e.button !== 0) {
            return
        }

        ;(e.currentTarget as Element).setPointerCapture(e.pointerId)

        const screen = fromCentre(e)
        start = { pointerId: e.pointerId, screen, world: toWorld(screen) }

        if (getSelectionMode(e) === 'set') {
            clearSelection()
        }
    }

    const onPointermove = (e: PointerEvent): void => {
        if (e.pointerId !== start?.pointerId) {
            return
        }

        const { pointerId, screen, world } = start
        const { x, y } = fromCentre(e)

        if (!isActive() && Math.hypot(x - screen.x, y - screen.y) <= THRESHOLD) {
            return
        }

        rafBatcher.schedule('selection-region-drag', (state) => {
            state.registry.selection.region = { isActive: true, pointerId, from: world, to: toWorld({ x, y }) }
        })
    }

    const onPointerup = (e: PointerEvent): void => {
        if (e.pointerId !== start?.pointerId) {
            return
        }

        rafBatcher.flushSync()
        start = null

        if (isActive()) {
            commitRegionSelection(getSelectionMode(e))
        }
    }

    const onPointercancel = (): void => {
        start = null
        rafBatcher.cancel('selection-region-drag')
        apply((state) => {
            state.registry.selection.region = { isActive: false }
        })
    }

    return { onPointerdown, onPointermove, onPointerup, onPointercancel }
}
