export const getCircle = (cx: number, cy: number, radius: number): string => {
    const half = `a ${radius} ${radius} 0 0 1`

    return `M ${cx - radius} ${cy} ${half} ${radius * 2} 0 ${half} ${-radius * 2} 0 Z`
}

/** The arrow at the loose end of a wire, which points away from the port that it starts at. */
export const getWireArrow = ({ x, y }: { x: number; y: number }, isOutput: boolean): string => {
    const side = isOutput ? 1 : -1

    return `M ${x} ${y - 6} l ${side * 12} 6 l ${side * -12} 6`
}
