import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import type { EffectScope } from 'vue'
import { createInstance, initialState, store, syncPresence } from '@adaptive-network/nodepen-core'
import type { NodeTemplate } from '@adaptive-network/nodepen-core'
import { followRemoteDrags } from './useRemoteDrags'

const { apply, loadDocument } = store.getState().dispatch

const template = {
    guid: 'x',
    name: 'Node',
    nickName: 'Node',
    category: 'Params',
    inputs: [],
    outputs: [],
    toggles: [],
} as unknown as NodeTemplate

const loadNode = (x: number): void => loadDocument({
    ...initialState.document,
    id: 'test',
    nodes: { a: { ...createInstance(template), instanceId: 'a', position: { x, y: 0 } } },
})

const drag = (x: number, isFinal: boolean): void => apply((state) => syncPresence(state, {
    sessions: { jo: { userId: 'jo', name: 'Jo', color: 'red', kind: 'user', status: 'idle' } },
    drag: { a: { jo: { x, y: 0, isFinal } } },
}))

const settle = () => new Promise<void>((resolve) => setTimeout(resolve))

let scope: EffectScope
let drags: ReturnType<typeof followRemoteDrags>

beforeEach(() => {
    let time = 0
    vi.spyOn(performance, 'now').mockImplementation(() => time)
    // Every frame comes late enough to finish the movement.
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
        queueMicrotask(() => {
            time += 200
            callback()
        })
        return 1
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})

    store.setState(initialState)
    loadNode(0)
    scope = effectScope()
    drags = scope.run(followRemoteDrags)!
})
afterEach(() => {
    scope.stop()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

it('draws the node where someone else drags it', async () => {
    drag(50, false)
    await settle()
    expect(drags.get('a')).toEqual({ x: 50, y: 0 })
})

// @lat: [[tests#Nuxt layer#Remote drags hold their place]]
it('keeps it there after the drag, until the document has the result', async () => {
    drag(50, false)
    drag(80, true)
    await settle()
    expect(drags.get('a')).toEqual({ x: 80, y: 0 })

    loadNode(80)
    await settle()
    expect(drags.has('a')).toBe(false)

    // The app still sends the finished drag, after the node moved on.
    loadNode(200)
    drag(80, true)
    await settle()
    expect(drags.has('a')).toBe(false)
})

it('also works when the document arrives first', async () => {
    drag(50, false)
    loadNode(80)
    drag(80, true)
    await settle()
    expect(drags.has('a')).toBe(false)
})
