import { describe, expect, it } from 'vitest'
import { findFreePlace } from './gestures'

const area = { x: 0, y: 0, width: 800, height: 600 }
const size = { width: 100, height: 50 }

describe('findFreePlace', () => {
    it('keeps a place that is free', () => {
        expect(findFreePlace(size, { x: 333, y: 222 }, area, [])).toEqual({ x: 333, y: 222 })
    })

    it('goes beside what is already there', () => {
        const taken = { x: 300, y: 200, width: 200, height: 200 }
        const { x, y } = findFreePlace(size, { x: 350, y: 250 }, area, [taken])

        expect(x + size.width <= 300 || x >= 500 || y + size.height <= 200 || y >= 400).toBe(true)
    })

    it('comes back into view', () => {
        const { x, y } = findFreePlace(size, { x: 5000, y: -5000 }, area, [])

        expect(x).toBeGreaterThan(600)
        expect(y).toBe(0)
    })

    it('uses the wanted place when everything is full', () => {
        expect(findFreePlace(size, { x: 10, y: 10 }, area, [area])).toEqual({ x: 10, y: 10 })
    })
})
