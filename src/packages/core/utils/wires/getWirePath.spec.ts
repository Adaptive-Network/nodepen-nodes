import { getWirePath } from './getWirePath'

describe('getWirePath', () => {
    it('passes through the midpoint of the two ports', () => {
        const path = getWirePath({ x: 0, y: 0 }, { x: 100, y: 50 })

        expect(path).toMatch(/^M 0 0C /)
        expect(path).toMatch(/ 50 25S /)
        expect(path).toMatch(/ 100 50$/)
    })

    it('leaves to the right and arrives from the left, even when the input is behind the output', () => {
        const numbers = getWirePath({ x: 100, y: 0 }, { x: 0, y: 0 }).match(/-?[\d.]+/g)!.map(Number)

        expect(numbers[2]).toBeGreaterThan(100)
        expect(numbers[8]).toBeLessThan(0)
    })
})
