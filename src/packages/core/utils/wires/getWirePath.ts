import { distance, pointAt } from '@core/utils/numerics'

type Point = { x: number; y: number }

/** The svg path of a wire from an output port to an input port, in world space. */
export const getWirePath = (start: Point, end: Point): string => {
    const mid = {
        x: (start.x + end.x) / 2,
        y: (start.y + end.y) / 2,
    }

    const dist = distance([start.x, start.y], [end.x, end.y])
    const width = Math.abs(end.x - start.x)

    // Calculate horizontal offset from port for bezier control point
    const lead = Math.max(width / 2, dist / 2)
    const invert = start.x < end.x ? 1 : -1

    const startLead = {
        x: start.x < end.x ? start.x + lead * invert : start.x - lead * invert,
        y: start.y,
    }
    const endLead = {
        x: start.x < end.x ? end.x - lead * invert : end.x + lead * invert,
        y: end.y,
    }

    const aLeftAnchor = pointAt([start.x, start.y], [startLead.x, startLead.y], 0.7)
    const aRightAnchor = pointAt([mid.x, mid.y], [aLeftAnchor.x, aLeftAnchor.y], 0.5)

    // path `S` directive makes `bLeftAnchor` a reflection of `aRightAnchor`
    const bRightAnchor = pointAt([end.x, end.y], [endLead.x, endLead.y], 0.7)

    return [
        `M ${start.x} ${start.y}`,
        `C ${aLeftAnchor.x} ${aLeftAnchor.y} ${aRightAnchor.x} ${aRightAnchor.y} ${mid.x} ${mid.y}`,
        `S ${bRightAnchor.x} ${bRightAnchor.y} ${end.x} ${end.y}`,
    ].join('')
}
