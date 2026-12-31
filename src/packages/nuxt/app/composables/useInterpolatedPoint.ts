import { onScopeDispose, shallowRef, watch } from 'vue'
import type { ShallowRef } from 'vue'
import type { Point } from '../lib/canvas'
import { createInterpolation } from '../lib/interpolation'

/** Follows a point smoothly. It is null while there is no point, and the next one starts in place. */
export function useInterpolatedPoint(point: () => Point | null | undefined): Readonly<ShallowRef<Point | null>> {
    const drawn = shallowRef<Point | null>(null)

    const interpolation = createInterpolation((next) => {
        drawn.value = next
    })

    watch(
        point,
        (next) => {
            if (next) {
                interpolation.move(next)
            } else {
                interpolation.stop()
                drawn.value = null
            }
        },
        { immediate: true }
    )

    onScopeDispose(interpolation.stop)

    return drawn
}
