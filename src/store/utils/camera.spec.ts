import { getCameraFrame } from './camera'
import { initialState } from '../state'

describe('getCameraFrame', () => {
    it('keeps the camera at the centre of the viewBox, with room to pan on every side', () => {
        const { width, height, extents } = getCameraFrame({
            ...initialState.camera,
            anchor: { x: 100, y: -50 },
            viewport: { width: 800, height: 600 },
            zoom: 2,
        })

        expect([width, height]).toEqual([1600, 1200])
        expect(extents.width).toBe(800)
        expect(extents.x + extents.width / 2).toBe(100)
        // The camera's y axis points up, the svg's points down.
        expect(extents.y + extents.height / 2).toBe(50)
    })
})
