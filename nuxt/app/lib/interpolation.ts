import type { Point } from './canvas'

/** Kept a little behind, so that there are always two positions to draw between. */
const DELAY_MS = 100

const now = (): number => performance.now()

/** Turns the few positions a second that arrive over a network into a smooth movement. */
export function createInterpolation(draw: (point: Point) => void) {
    let samples: { time: number; point: Point }[] = []
    let frame: number | null = null

    const tick = (): void => {
        const time = now() - DELAY_MS

        // Drop what is no longer needed to draw `time`.
        while (samples.length > 1 && samples[1]!.time <= time) {
            samples.shift()
        }

        const [a, b] = samples
        const t = a && b ? Math.max(0, (time - a.time) / (b.time - a.time)) : 0

        if (a) {
            draw(b ? { x: a.point.x + (b.point.x - a.point.x) * t, y: a.point.y + (b.point.y - a.point.y) * t } : a.point)
        }

        frame = b ? requestAnimationFrame(tick) : null
    }

    return {
        /** Goes straight to a position. */
        jump(point: Point): void {
            samples = [{ time: now(), point }]
            draw(point)
        },
        /** Moves to a position, from the last one. */
        move(point: Point): void {
            const last = samples.at(-1)

            if (!last) {
                this.jump(point)
                return
            }

            if (frame === null) {
                // It stood still until now, however long ago it arrived there.
                samples = [{ time: now() - DELAY_MS, point: last.point }]
                frame = requestAnimationFrame(tick)
            }

            samples.push({ time: now(), point })
        },
        stop(): void {
            if (frame !== null) {
                cancelAnimationFrame(frame)
                frame = null
            }

            samples = []
        },
    }
}
