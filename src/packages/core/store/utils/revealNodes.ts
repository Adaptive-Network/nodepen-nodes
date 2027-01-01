import { CAMERA } from '@core/constants'
import { getNodeExtents } from '@core/utils/node-dimensions'
import type { NodesAppState } from '../state'
import { commitCameraAnchor } from './camera'

/** Screen pixels to keep free on each side, which is where the panels float. */
const MARGIN = 100

/**
 * Centres the nodes, and zooms out if needed, but only when some of them are outside the view. `top` is how many screen
 * pixels at the top are covered by something else. What is under a panel at the left isn't in view either.
 */
export const revealNodes = (state: NodesAppState, nodeIds: string[], top = 0): void => {
    const extents = nodeIds.map((id) => getNodeExtents(state.document.nodes[id]))

    if (extents.length === 0) {
        return
    }

    const { camera } = state
    const { viewport, position, zoom } = camera
    const { inset } = state.ui.sidebar

    const left = Math.min(...extents.map(({ from }) => from.x))
    const upper = Math.min(...extents.map(({ from }) => from.y))
    const right = Math.max(...extents.map(({ to }) => to.x))
    const lower = Math.max(...extents.map(({ to }) => to.y))

    // The camera's y points up.
    const isInWidth =
        (position.x - left) * zoom <= viewport.width / 2 - inset && (right - position.x) * zoom <= viewport.width / 2
    const isBelowTop = (-position.y - upper) * zoom <= viewport.height / 2 - top
    const isAboveBottom = (lower + position.y) * zoom <= viewport.height / 2

    if (isInWidth && isBelowTop && isAboveBottom) {
        return
    }

    const fit = Math.min(
        Math.max(viewport.width - inset - MARGIN * 2, 1) / Math.max(right - left, 1),
        Math.max(viewport.height - MARGIN * 2, 1) / Math.max(lower - upper, 1)
    )

    camera.zoom = Math.max(Math.min(zoom, fit), CAMERA.MINIMUM_ZOOM)
    camera.position = { x: (left + right - inset / camera.zoom) / 2, y: -(upper + lower) / 2 }
    commitCameraAnchor(state)
}
