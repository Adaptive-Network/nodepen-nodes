import type { Box, Point } from './canvas'

/** What the pointer of an instruction is doing now. */
export type GestureScene = {
    /** In pixels from the top left corner of the editor. Null while no gesture plays. */
    cursor: Point | null
    isPressed: boolean
    /** Whether the pointer holds what the instruction is about, or has already let go of it. */
    drag: 'none' | 'held' | 'dropped'
    /** The search box, with its top middle half a line above `at`, and what is typed in it. */
    search: { at: Point; text: string } | null
}

export const createScene = (): GestureScene => ({ cursor: null, isPressed: false, drag: 'none', search: null })

const ease = (t: number): number => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** The steps that gestures are made of. Each one stops by throwing once `signal` is aborted. */
export function createHand(scene: GestureScene, signal: AbortSignal, isStill: boolean) {
    /** Calls `draw` every frame, with how far along it is. */
    const animate = (ms: number, draw: (t: number) => void): Promise<void> =>
        new Promise((resolve, reject) => {
            const start = performance.now()

            const tick = (): void => {
                if (signal.aborted) {
                    reject(signal.reason)
                    return
                }

                const t = ms > 0 ? Math.min((performance.now() - start) / ms, 1) : 1
                draw(t)

                if (t < 1) {
                    requestAnimationFrame(tick)
                } else {
                    resolve()
                }
            }

            tick()
        })

    return {
        /** Goes to a place. That is a function, because the canvas can move meanwhile. */
        moveTo: (getTarget: () => Point, ms: number): Promise<void> => {
            const first = getTarget()
            const from = scene.cursor ?? { x: first.x + 90, y: first.y + 70 }

            return animate(isStill ? 0 : ms, (t) => {
                const to = getTarget()
                const k = ease(t)

                scene.cursor = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
            })
        },
        /** Stays at a place, also when the canvas moves. */
        stayAt: (getTarget: () => Point, ms: number): Promise<void> =>
            animate(ms, () => {
                scene.cursor = getTarget()
            }),
        press: async (getTarget: () => Point, ms = 250): Promise<void> => {
            scene.isPressed = true
            await animate(isStill ? 0 : ms, () => {
                scene.cursor = getTarget()
            })
        },
        release: (): void => {
            scene.isPressed = false
        },
        /** Puts the pointer away for a moment, so that it is clear that a gesture starts again. */
        rest: (ms: number): Promise<void> => {
            Object.assign(scene, createScene())

            return animate(ms, () => {})
        },
    }
}

const overlaps = (a: Box, b: Box, margin: number): boolean =>
    a.x < b.x + b.width + margin
    && b.x < a.x + a.width + margin
    && a.y < b.y + b.height + margin
    && b.y < a.y + a.height + margin

/**
 * The free place of a size that is nearest to a point, or the point itself when there is none. All are top left corners
 * in the same coordinates.
 */
export const findFreePlace = (size: { width: number; height: number }, wanted: Point, area: Box, taken: Box[]): Point => {
    const STEP = 40
    const MARGIN = 10

    const isFree = ({ x, y }: Point): boolean =>
        x >= area.x
        && y >= area.y
        && x + size.width <= area.x + area.width
        && y + size.height <= area.y + area.height
        && !taken.some((box) => overlaps({ x, y, ...size }, box, MARGIN))

    if (isFree(wanted)) {
        return wanted
    }

    let best: Point | null = null
    let bestDistance = Infinity

    for (let x = area.x; x <= area.x + area.width - size.width; x += STEP) {
        for (let y = area.y; y <= area.y + area.height - size.height; y += STEP) {
            const distance = Math.hypot(x - wanted.x, y - wanted.y)

            if (distance < bestDistance && isFree({ x, y })) {
                best = { x, y }
                bestDistance = distance
            }
        }
    }

    return best ?? wanted
}
