import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, isReactive, ref } from 'vue'
import { store } from '@adaptive-network/nodepen-core'
import { useNodesStore } from './useNodesStore'

const { apply } = store.getState().dispatch

const setName = (name: string): void => apply((state) => {
    state.document.meta = { ...state.document.meta, name }
})

describe('useNodesStore', () => {
    beforeEach(() => setName('first'))

    it('follows the store', () => {
        effectScope().run(() => {
            const name = useNodesStore((state) => state.document.meta?.name)
            expect(name.value).toBe('first')

            setName('second')
            expect(name.value).toBe('second')
        })
    })

    it('follows a ref used inside the selector', () => {
        effectScope().run(() => {
            const key = ref<'x' | 'y'>('x')
            store.setState({ camera: { ...store.getState().camera, position: { x: 1, y: 2 } } })

            const value = useNodesStore((state) => state.camera.position[key.value])
            expect(value.value).toBe(1)

            key.value = 'y'
            expect(value.value).toBe(2)
        })
    })

    // @lat: [[tests#Nuxt layer#Store objects are not proxied]]
    it('returns store objects as they are, without a proxy', () => {
        effectScope().run(() => {
            const document = useNodesStore((state) => state.document)

            expect(document.value).toBe(store.getState().document)
            expect(isReactive(document.value)).toBe(false)
        })
    })

    it('stops listening when its scope ends', () => {
        const selector = vi.fn(() => 0)
        const scope = effectScope()
        scope.run(() => useNodesStore(selector))
        scope.stop()
        selector.mockClear()

        setName('second')
        expect(selector).not.toHaveBeenCalled()
    })
})
