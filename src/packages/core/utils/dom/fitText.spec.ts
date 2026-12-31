import { getFittingFontSize } from './fitText'

// @lat: [[tests#Theme#Wide fonts shrink to fit]]
describe('getFittingFontSize', () => {
    it('keeps the size of a text that fits', () => {
        expect(getFittingFontSize(16, 80, 10, 100)).toBe(16)
    })

    it('makes a text in a wide font fit', () => {
        // 10 characters, each as wide as they are high
        expect(getFittingFontSize(16, 160, 10, 120)).toBe(12)
    })

    it('does not go below the width that the default fonts would have', () => {
        expect(getFittingFontSize(10, 200, 20, 50)).toBe(6)
    })

    it('leaves a long text in a normal font to be cut off', () => {
        expect(getFittingFontSize(10, 110, 20, 50)).toBe(10)
    })
})
