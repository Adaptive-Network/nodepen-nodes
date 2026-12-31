import { onScopeDispose } from 'vue'
import { store } from '@adaptive-network/nodepen-core'

const MAX_DISTANCE = 6
const MAX_DELAY_MS = 500

type Press = { x: number; y: number; time: number; count: number }

/**
 * A listener for a click, or a double click with `count` 2, on part of a node that also drags the node.
 * `click` events don't work there: the drag captures the pointer, so the browser sends them to the node.
 */
export function usePress(onPress: (e: PointerEvent) => void, count: 1 | 2 = 1) {
    let press: Press | null = null

    const isNear = (e: PointerEvent): boolean =>
        !!press && Math.hypot(e.clientX - press.x, e.clientY - press.y) <= MAX_DISTANCE

    const onPointerup = (e: PointerEvent): void => {
        stop()

        if (e.type === 'pointerup' && press?.count === count && isNear(e)) {
            press = null
            onPress(e)
        }
    }

    const stop = (): void => {
        document.removeEventListener('pointerup', onPointerup)
        document.removeEventListener('pointercancel', onPointerup)
    }

    onScopeDispose(stop)

    return {
        pointerdown: (e: PointerEvent): void => {
            if (e.button !== 0 || !store.getState().app.flags.isEditable) {
                return
            }

            const isRepeat = isNear(e) && e.timeStamp - press!.time <= MAX_DELAY_MS

            press = {
                x: e.clientX,
                y: e.clientY,
                time: e.timeStamp,
                count: isRepeat ? press!.count + 1 : 1,
            }

            document.addEventListener('pointerup', onPointerup)
            document.addEventListener('pointercancel', onPointerup)
        },
    }
}
