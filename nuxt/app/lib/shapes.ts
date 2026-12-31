/** A rectangle with rounded corners at the origin, as svg path data. The right side can be square. */
export const getNodeOutline = (width: number, height: number, radius = 7, hasSquareRight = false): string => {
    const corner = (x: number, y: number): string => `A ${radius} ${radius} 0 0 1 ${x} ${y}`

    const right = hasSquareRight
        ? `H ${width} V ${height}`
        : `H ${width - radius} ${corner(width, radius)} V ${height - radius} ${corner(width - radius, height)}`

    return `M ${radius} 0 ${right} H ${radius} ${corner(0, height - radius)} V ${radius} ${corner(radius, 0)} Z`
}

export const getCircle = (cx: number, cy: number, radius: number): string => {
    const half = `a ${radius} ${radius} 0 0 1`

    return `M ${cx - radius} ${cy} ${half} ${radius * 2} 0 ${half} ${-radius * 2} 0 Z`
}

/** The arrow at the loose end of a wire, which points away from the port that it starts at. */
export const getWireArrow = ({ x, y }: { x: number; y: number }, isOutput: boolean): string => {
    const side = isOutput ? 1 : -1

    return `M ${x} ${y - 6} l ${side * 12} 6 l ${side * -12} 6`
}
