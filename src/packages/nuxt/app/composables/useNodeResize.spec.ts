import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { createInstance, initialState, store } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodeResize } from './useNodeResize'

const { apply, loadDocument } = store.getState().dispatch

const template = {
    guid: '59e0b89a-e487-49f8-bab8-b5bab16be14c',
    name: 'Panel',
    nickName: 'Panel',
    category: 'Params',
    inputs: [],
    outputs: [],
    toggles: [],
} as unknown as NodeTemplate

const panel: DocumentNode = { ...createInstance(template), instanceId: 'a', position: { x: 100, y: 100 } }

const pointer = (clientX: number, clientY: number): PointerEvent => ({
    pointerId: 1,
    button: 0,
    clientX,
    clientY,
    currentTarget: { setPointerCapture: () => {} },
    stopPropagation: () => {},
}) as unknown as PointerEvent

const getNode = (): DocumentNode => store.getState().document.nodes.a!
const onSaveDocument = vi.fn()

const resize = (side: readonly [-1 | 0 | 1, -1 | 0 | 1], x: number, y: number) => {
    const listeners = effectScope().run(() => useNodeResize(getNode, side))!

    listeners.pointerdown(pointer(0, 0))
    listeners.pointermove(pointer(x, y))

    return listeners
}

describe('useNodeResize', () => {
    beforeEach(() => {
        onSaveDocument.mockClear()
        store.setState(initialState)
        loadDocument({ ...initialState.document, nodes: { a: panel } })
        apply((state) => {
            state.callbacks = { onSaveDocument }
            state.app.flags.isEditable = true
            state.camera.zoom = 2
        })
    })

    it('moves the edge by the distance in the document, with the port on it, and saves once', () => {
        resize([1, 0], 60, 60).pointerup(pointer(60, 60))

        expect(getNode().dimensions).toEqual({ width: 230, height: 150 })
        expect(getNode().position).toEqual({ x: 100, y: 100 })
        expect(getNode().anchors.output).toEqual({ dx: 230, dy: 75 })
        expect(onSaveDocument).toHaveBeenCalledTimes(1)
    })

    it('keeps the opposite corner in place, also at the smallest size', () => {
        resize([-1, -1], 2000, 2000).pointerup(pointer(2000, 2000))

        const { position, dimensions } = getNode()

        expect(dimensions).toEqual({ width: 60, height: 40 })
        expect([position.x + dimensions.width, position.y + dimensions.height]).toEqual([300, 250])
    })

    it('puts the node back when the browser cancels the drag', () => {
        resize([-1, 0], -40, 0).pointercancel()

        expect(getNode()).toEqual(panel)
        expect(onSaveDocument).not.toHaveBeenCalled()
    })

    it('does nothing when the document is read-only, or when the pointer never moved', () => {
        resize([1, 0], 0, 0).pointerup(pointer(0, 0))
        apply((state) => {
            state.app.flags.isEditable = false
        })
        resize([1, 0], 60, 0).pointerup(pointer(60, 0))

        expect(getNode().dimensions).toEqual(panel.dimensions)
        expect(onSaveDocument).not.toHaveBeenCalled()
    })
})
