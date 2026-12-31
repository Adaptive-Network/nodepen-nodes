const circle = (radius: number, z: number): number[] =>
    Array.from({ length: 49 }, (_, i) => (i * Math.PI) / 24).flatMap((angle) => [
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        z,
    ])

/** A vase of circles, in the format that the 3D view loads. Your compute server makes this file. */
const batch = {
    materials: [],
    groups: [],
    compressedData: '',
    items: Array.from({ length: 24 }, (_, i) => ({
        kind: 'curve',
        id: `circle-${i}`,
        name: `Circle ${i}`,
        layer: 'Vase',
        color: '#2f7d62',
        width: 2,
        points: circle(6 + 3 * Math.sin(i / 4), i),
    })),
}

export const modelUrl = `data:application/json,${encodeURIComponent(JSON.stringify(batch))}`
