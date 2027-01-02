import { CAMERA } from '@core/constants'
import { getNodeExtents } from '@core/utils/node-dimensions'
import type { NodesAppState } from '../state'
import { commitCameraAnchor } from './camera'

/** Screen pixels to keep free on each side, which is where the panels float. Less where there is little room. */
const MARGIN = 100

const getRoom = (size: number): number => Math.max(size - Math.min(MARGIN, size / 6) * 2, 1)

/** Where something is going to be, from its top left corner. */
type Place = { x: number; y: number; width: number; height: number }

type Box = { left: number; upper: number; right: number; lower: number }

const getBox = (state: NodesAppState, nodeIds: string[], place?: Place): Box => {
    const extents = nodeIds.map((id) => getNodeExtents(state.document.nodes[id]))

    if (place) {
        const { x, y, width, height } = place
        extents.push({ from: { x, y }, to: { x: x + width, y: y + height } })
    }

    return {
        left: Math.min(...extents.map(({ from }) => from.x)),
        upper: Math.min(...extents.map(({ from }) => from.y)),
        right: Math.max(...extents.map(({ to }) => to.x)),
        lower: Math.max(...extents.map(({ to }) => to.y)),
    }
}

const isInView = ({ camera, ui }: NodesAppState, { left, upper, right, lower }: Box, top: number): boolean => {
    const { viewport, position, zoom } = camera

    // The camera's y points up.
    return (position.x - left) * zoom <= viewport.width / 2 - ui.sidebar.inset
        && (right - position.x) * zoom <= viewport.width / 2
        && (-position.y - upper) * zoom <= viewport.height / 2 - top
        && (lower + position.y) * zoom <= viewport.height / 2
}

/** Whether you can see all of these nodes. What is under a panel at the left isn't in view. */
export const areNodesInView = (state: NodesAppState, nodeIds: string[]): boolean =>
    isInView(state, getBox(state, nodeIds), 0)

/**
 * Centres the nodes, and zooms out if needed, but only when some of them are outside the view. `top` is how many screen
 * pixels at the top are covered by something else. What is under a panel at the left isn't in view either. `place` has to
 * be in view too.
 */
export const revealNodes = (state: NodesAppState, nodeIds: string[], top = 0, place?: Place): void => {
    if (nodeIds.length === 0 && !place) {
        return
    }

    const box = getBox(state, nodeIds, place)

    if (isInView(state, box, top)) {
        return
    }

    const { left, upper, right, lower } = box
    const { camera } = state
    const { viewport, zoom } = camera
    const { inset } = state.ui.sidebar

    const fit = Math.min(
        getRoom(viewport.width - inset) / Math.max(right - left, 1),
        getRoom(viewport.height) / Math.max(lower - upper, 1)
    )

    camera.zoom = Math.max(Math.min(zoom, fit), CAMERA.MINIMUM_ZOOM)
    camera.position = { x: (left + right - inset / camera.zoom) / 2, y: -(upper + lower) / 2 }
    commitCameraAnchor(state)
}
