import type React from 'react'
import { useStore } from '$'
import { getCameraFrame, getCameraTranslation } from '@adaptive-network/nodepen-core'

type CameraProps = {
    width: string
    height: string
    viewBox: string
    style: React.CSSProperties
    /** The `viewBox` as numbers, for content that has to cover it (the grid). */
    extents: {
        x: number
        y: number
        width: number
        height: number
    }
}

/**
 * Root svg props for the current camera.
 */
export const useCameraProps = (): CameraProps => {
    const camera = useStore((state) => state.camera)

    const { width: w, height: h, overdraw, extents } = getCameraFrame(camera)

    // anchor-based transform
    const translation = getCameraTranslation(camera)

    return {
        width: `${w}px`,
        height: `${h}px`,
        viewBox: [extents.x, extents.y, extents.width, extents.height].join(' '),
        style: {
            position: 'absolute',
            left: `${-overdraw.x}px`,
            top: `${-overdraw.y}px`,
            transform: `translate3d(${translation.x}px, ${translation.y}px, 0)`,
            willChange: 'transform',
        },
        extents,
    }
}
