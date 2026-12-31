import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Point } from './canvas'
import { createInterpolation } from './interpolation'

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance'] })
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
        frame = callback
        return 1
    })
    vi.stubGlobal('cancelAnimationFrame', () => {
        frame = null
    })
})
afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

let frame: (() => void) | null = null

const draw = (ms: number): void => {
    vi.advanceTimersByTime(ms)
    const callback = frame
    frame = null
    callback?.()
}

it('starts in place, moves in a straight line and stops where it should', () => {
    const drawn: Point[] = []
    const interpolation = createInterpolation((point) => drawn.push(point))

    interpolation.move({ x: 0, y: 0 })
    expect(drawn).toEqual([{ x: 0, y: 0 }])

    // However long it stood still, the move itself starts now.
    vi.advanceTimersByTime(5000)
    interpolation.move({ x: 100, y: 50 })
    draw(50)
    expect(drawn.at(-1)).toEqual({ x: 50, y: 25 })

    draw(50)
    expect(drawn.at(-1)).toEqual({ x: 100, y: 50 })
    expect(frame).toBeNull()
})

it('draws nothing after it is stopped', () => {
    const drawn: Point[] = []
    const interpolation = createInterpolation((point) => drawn.push(point))

    interpolation.jump({ x: 0, y: 0 })
    interpolation.move({ x: 100, y: 0 })
    interpolation.stop()
    draw(100)

    expect(drawn).toHaveLength(1)
})
