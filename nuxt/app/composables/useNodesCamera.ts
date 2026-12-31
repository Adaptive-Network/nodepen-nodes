import { computed, onMounted, onScopeDispose } from 'vue'
import type { CSSProperties, Ref } from 'vue'
import {
    CAMERA,
    clamp,
    commitCameraAnchor,
    getCameraFrame,
    getCameraTranslation,
    handleOverdrawLimit,
    rafBatcher,
    store,
    targetIsScrollable,
} from '@nodepen/nodes/core'
import { useNodesStore } from './useNodesStore'

type Point = { x: number; y: number }

/** Pans and zooms the shared camera from pointer events on `element`. */
export function useNodesCamera(element: Readonly<Ref<HTMLElement | null>>) {
    const { apply, setCameraPosition } = store.getState().dispatch

    const camera = useNodesStore((state) => state.camera)

    const frame = computed(() => getCameraFrame(camera.value))

    // While panning, the svgs only move by a css transform. They are redrawn when a pan ends, or when it
    // reaches the edge of what is already drawn. `viewBox` is therefore the same string on most frames.
    const svgProps = computed(() => {
        const { width, height, extents } = frame.value

        return { width, height, viewBox: [extents.x, extents.y, extents.width, extents.height].join(' ') }
    })

    const svgStyle = computed((): CSSProperties => {
        const { overdraw } = frame.value
        const { x, y } = getCameraTranslation(camera.value)

        return {
            left: `${-overdraw.x}px`,
            top: `${-overdraw.y}px`,
            transform: `translate3d(${x}px, ${y}px, 0)`,
        }
    })

    /** Position on screen, measured from the centre of the editor. */
    const fromCentre = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
        const { left, top, width, height } = element.value!.getBoundingClientRect()

        return { x: clientX - left - width / 2, y: clientY - top - height / 2 }
    }

    /** Moves the camera so that `world` is drawn at `screen`. The camera's y axis points up. */
    const placeAt = (world: Point, screen: Point, zoom: number): void => {
        rafBatcher.schedule(
            'camera-move',
            (state) => {
                const isZooming = state.camera.zoom !== zoom

                state.camera.zoom = zoom
                state.camera.position = { x: world.x - screen.x / zoom, y: screen.y / zoom - world.y }

                if (isZooming) {
                    commitCameraAnchor(state)
                } else {
                    handleOverdrawLimit(state)
                }
            },
            (state) => state.callbacks?.onCameraMove?.(state)
        )
    }

    const toWorld = (screen: Point): Point => {
        const { position, zoom } = store.getState().camera

        return { x: position.x + screen.x / zoom, y: screen.y / zoom - position.y }
    }

    // One pointer pans. Two pan and zoom, around the point between them.
    const pointers = new Map<number, Point>()
    let gesture: { world: Point; spread: number; zoom: number } | null = null

    const measure = (): { centre: Point; spread: number } => {
        const [a, b = a] = [...pointers.values()] as [Point, Point?]

        return { centre: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: Math.hypot(a.x - b.x, a.y - b.y) }
    }

    const restartGesture = (): void => {
        // Apply the last move first, so that the new gesture starts from where the camera really is.
        rafBatcher.flushSync()
        apply(commitCameraAnchor)

        if (pointers.size === 0) {
            gesture = null
            return
        }

        const { centre, spread } = measure()
        gesture = { world: toWorld(centre), spread, zoom: store.getState().camera.zoom }
    }

    const onPointerdown = (e: PointerEvent): void => {
        // The left button is for selecting, as in the React version.
        if (e.pointerType === 'mouse' && e.button !== 2) {
            return
        }

        element.value?.setPointerCapture(e.pointerId)
        pointers.set(e.pointerId, fromCentre(e))
        restartGesture()
    }

    const onPointermove = (e: PointerEvent): void => {
        if (!gesture || !pointers.has(e.pointerId)) {
            return
        }

        pointers.set(e.pointerId, fromCentre(e))

        const { centre, spread } = measure()
        const scale = gesture.spread > 0 ? spread / gesture.spread : 1

        placeAt(gesture.world, centre, clamp(gesture.zoom * scale, CAMERA.MINIMUM_ZOOM, CAMERA.MAXIMUM_ZOOM))
    }

    const onPointerup = (e: PointerEvent): void => {
        if (pointers.delete(e.pointerId)) {
            restartGesture()
        }
    }

    const onWheel = (e: WheelEvent): void => {
        if (targetIsScrollable(e)) {
            return
        }

        e.preventDefault()

        const { zoom } = store.getState().camera
        const nextZoom = clamp(zoom + (e.deltaY > 0 ? -0.1 : 0.1), CAMERA.MINIMUM_ZOOM, CAMERA.MAXIMUM_ZOOM)
        const cursor = fromCentre(e)

        placeAt(toWorld(cursor), cursor, nextZoom)
    }

    const listeners = {
        pointerdown: onPointerdown,
        pointermove: onPointermove,
        pointerup: onPointerup,
        pointercancel: onPointerup,
        wheel: onWheel,
        contextmenu: (e: MouseEvent) => e.preventDefault(),
    }

    let observer: ResizeObserver | undefined

    onMounted(() => {
        const { width, height } = element.value!.getBoundingClientRect()
        const { x, y } = store.getState().camera.position

        if (x === 0 && y === 0) {
            // Start with the world's origin near the top left corner.
            setCameraPosition(width / 2 + 25, height / -2 - 25)
        }

        observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry!.contentRect

            apply((state) => {
                state.camera.viewport = { width, height }
                commitCameraAnchor(state)
            })
        })
        observer.observe(element.value!)
    })

    onScopeDispose(() => {
        observer?.disconnect()
        rafBatcher.cancel('camera-move')
    })

    return { svgProps, svgStyle, listeners }
}
