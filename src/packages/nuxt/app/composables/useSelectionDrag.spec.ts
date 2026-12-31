import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { initialState, store } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { useSelectionDrag } from './useSelectionDrag'

// Runs each scheduled update when the pointer is released, as if no frame was drawn in between.
vi.stubGlobal('requestAnimationFrame', () => 1)
vi.stubGlobal('cancelAnimationFrame', () => {})

const { apply, loadDocument, selectNodes, toggleDragCopy } = store.getState().dispatch

const createNode = (instanceId: string): DocumentNode => ({
    instanceId,
    templateId: 'test-template',
    position: { x: 10, y: 10 },
    status: { isEnabled: true, isVisible: true, isProvisional: false },
    dimensions: { width: 100, height: 50 },
    anchors: { labelDeltaX: { dx: 50, dy: 0 } },
    sources: {},
    values: {},
    inputs: {},
    outputs: {},
    portConfigurations: {},
})

const pointer = (clientX: number, clientY: number, options: Partial<PointerEvent> = {}): PointerEvent => ({
    pointerType: 'mouse',
    pointerId: 1,
    button: 0,
    clientX,
    clientY,
    currentTarget: { setPointerCapture: () => {} },
    stopPropagation: () => {},
    ...options,
}) as unknown as PointerEvent

const positions = () => Object.values(store.getState().document.nodes).map(({ position }) => [position.x, position.y])

const onSaveDocument = vi.fn()

describe('useSelectionDrag', () => {
    beforeEach(() => {
        onSaveDocument.mockClear()
        store.setState(initialState)
        loadDocument({ ...initialState.document, nodes: { a: createNode('a'), b: createNode('b') } })
        apply((state) => {
            state.callbacks = { onSaveDocument }
            state.camera.zoom = 2
        })
    })

    const scope = effectScope()
    const drag = scope.run(() => useSelectionDrag((mode) => selectNodes(['a'], mode)))!

    it('moves the selection by the distance in the document, and saves', () => {
        drag.pointerdown(pointer(0, 0))
        drag.pointermove(pointer(10, 10))
        expect(positions()).toEqual([[10, 10], [10, 10]])

        drag.pointerup(pointer(40, 20))
        expect(positions()).toEqual([[30, 20], [10, 10]])
        expect(onSaveDocument).toHaveBeenCalledTimes(1)
    })

    // @lat: [[tests#Nuxt layer#Clicks do not save]]
    it('does not save a click', () => {
        drag.pointerdown(pointer(0, 0))
        drag.pointerup(pointer(0, 0))
        expect(onSaveDocument).not.toHaveBeenCalled()
    })

    // @lat: [[tests#Nuxt layer#Cancelled drags are undone]]
    it('puts everything back when the pointer is cancelled', () => {
        drag.pointerdown(pointer(0, 0))
        drag.pointermove(pointer(40, 20))
        toggleDragCopy(true)
        drag.pointercancel()

        expect(positions()).toEqual([[10, 10], [10, 10]])
        expect(store.getState().registry.drag.isActive).toBe(false)
        expect(onSaveDocument).not.toHaveBeenCalled()
    })

    it('only selects when editing is off', () => {
        apply((state) => {
            state.app.flags.isEditable = false
        })
        drag.pointerdown(pointer(0, 0))
        drag.pointerup(pointer(40, 20))

        expect(store.getState().registry.selection.nodes).toEqual(['a'])
        expect(positions()).toEqual([[10, 10], [10, 10]])
    })
})
