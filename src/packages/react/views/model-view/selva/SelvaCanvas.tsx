import React, { useEffect, useRef } from 'react'
import { useDispatch } from '@/store'
import { useFlag } from '@/hooks/useFlag'
import { createModelViewer } from '@core/model-view/selva/createModelViewer'

const SelvaCanvas = () => {
    const { clearInterface } = useDispatch()

    const isThumbnail = useFlag('isThumbnail')
    const isHomePage = useFlag('isHomePage')

    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const container = containerRef.current

        if (!container) {
            return
        }

        const viewer = createModelViewer(container)

        return () => {
            viewer.dispose()
        }
    }, [isThumbnail, isHomePage])

    return (
        <div
            className="np-w-full np-h-full np-relative"
            onPointerDown={() => {
                clearInterface()
            }}
        >
            <div ref={containerRef} className="np-w-full np-h-full" />
        </div>
    )
}

export default React.memo(SelvaCanvas)
