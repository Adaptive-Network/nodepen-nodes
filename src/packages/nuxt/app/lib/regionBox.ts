import type { Point } from './canvas'

/** The attributes of the rectangle that you drag to select nodes. */
export const getRegionBox = ({ from, to }: { from: Point; to: Point }) => ({
    'x': Math.min(from.x, to.x),
    'y': Math.min(from.y, to.y),
    'width': Math.abs(to.x - from.x),
    'height': Math.abs(to.y - from.y),
    'rx': 6,
    // Drawn from right to left, a region also selects the nodes that it only touches.
    'data-mode': from.x < to.x ? 'contains' : 'intersects',
})
