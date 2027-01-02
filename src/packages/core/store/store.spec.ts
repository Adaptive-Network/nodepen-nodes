import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals'
import type * as NodePen from '@core/types'
import { areNodesInView, findInstructionNodes, followInstruction, rafBatcher, store } from '@core'
import { initialState } from './state'

// These go through `@/core`, not `./store`, so they describe the store both frameworks see.

const createNode = (instanceId: string, overrides: Partial<NodePen.DocumentNode> = {}): NodePen.DocumentNode => ({
    instanceId,
    templateId: 'test-template',
    position: { x: 0, y: 0 },
    status: { isEnabled: true, isVisible: true, isProvisional: false },
    dimensions: { width: 100, height: 50 },
    anchors: { labelDeltaX: { dx: 50, dy: 0 } },
    sources: { in: [] },
    values: {},
    inputs: { in: 0 },
    outputs: { out: 0 },
    portConfigurations: {},
    ...overrides,
})

const createDocument = (...nodes: NodePen.DocumentNode[]): NodePen.Document => ({
    ...initialState.document,
    id: 'test-document',
    nodes: Object.fromEntries(nodes.map((node) => [node.instanceId, node])),
})

const state = () => store.getState()
const { dispatch } = store.getState()

beforeEach(() => {
    store.setState(initialState)
    dispatch.loadDocument(createDocument(createNode('a'), createNode('b'), createNode('c')))
})

describe('subscriptions', () => {
    // @lat: [[tests#Store#Unchanged nodes keep their identity]]
    test('a change replaces the node it touched and keeps the others', () => {
        const before = state().document.nodes

        dispatch.apply((draft) => {
            draft.document.nodes['a'].position = { x: 10, y: 10 }
        })

        const after = state().document.nodes

        // Both frameworks rely on this to skip nodes that did not change.
        expect(after['a']).not.toBe(before['a'])
        expect(after['b']).toBe(before['b'])
    })

    test('subscribers hear changes until they unsubscribe', () => {
        const listener = jest.fn()
        const unsubscribe = store.subscribe(listener)

        dispatch.setCameraZoom(2)
        unsubscribe()
        dispatch.setCameraZoom(3)

        expect(listener).toHaveBeenCalledTimes(1)
        expect(state().camera.zoom).toBe(3)
    })
})

describe('loadDocument', () => {
    test('keeps the node id list in step with the document', () => {
        expect(state().registry.documentNodeIds).toEqual(['a', 'b', 'c'])
    })

    // @lat: [[tests#Store#Selection follows the document]]
    test('deselects nodes that are no longer in the document', () => {
        dispatch.selectNodes(['a', 'b'], 'set')
        dispatch.loadDocument(createDocument(createNode('b')))

        expect(state().registry.selection.nodes).toEqual(['b'])
    })

    // @lat: [[tests#Store#Placement survives a load]]
    test('keeps nodes that have not been placed yet', () => {
        const status = { isEnabled: true, isVisible: true, isProvisional: true }
        dispatch.loadDocument(createDocument(createNode('a'), createNode('new', { status })))
        dispatch.loadDocument(createDocument(createNode('a')))

        expect(Object.keys(state().document.nodes).sort()).toEqual(['a', 'new'])
    })
})

describe('selectNodes', () => {
    test('sets, adds and removes', () => {
        dispatch.selectNodes(['a'], 'set')
        dispatch.selectNodes(['b', 'c'], 'add')
        expect(state().registry.selection.nodes).toEqual(['a', 'b', 'c'])

        dispatch.selectNodes(['b'], 'remove')
        expect(state().registry.selection.nodes).toEqual(['a', 'c'])
    })

    test('ignores nodes that do not exist', () => {
        dispatch.selectNodes(['a', 'missing'], 'set')

        expect(state().registry.selection.nodes).toEqual(['a'])
    })
})

describe('drag', () => {
    test('moves the selected nodes and resets', () => {
        dispatch.selectNodes(['a', 'b'], 'set')
        dispatch.beginDrag()
        dispatch.apply((draft) => {
            draft.registry.drag.dx = 5
            draft.registry.drag.dy = -5
        })
        dispatch.endDrag()

        const { nodes } = state().document

        expect(nodes['a'].position).toEqual({ x: 5, y: -5 })
        expect(nodes['b'].position).toEqual({ x: 5, y: -5 })
        expect(nodes['c'].position).toEqual({ x: 0, y: 0 })
        expect(state().registry.drag).toEqual(initialState.registry.drag)
    })
})

describe('commitLiveWireEdit', () => {
    const connect = (from: string, to: string, mode: NodePen.WireEditMode) => {
        dispatch.apply((draft) => {
            draft.registry.wires.live = {
                cursor: null,
                target: { nodeInstanceId: to, portInstanceId: 'in' },
                connections: {
                    wire: {
                        portAnchor: { nodeInstanceId: from, portInstanceId: 'out' },
                        portAnchorType: 'output',
                    },
                },
                mode,
            }
        })
        dispatch.commitLiveWireEdit()
    }

    const sourcesOf = (id: string) => state().document.nodes[id].sources['in'].map((source) => source.nodeInstanceId)

    test('sets, merges and removes connections', () => {
        connect('a', 'c', 'set')
        expect(sourcesOf('c')).toEqual(['a'])

        connect('b', 'c', 'merge')
        connect('b', 'c', 'merge')
        expect(sourcesOf('c')).toEqual(['a', 'b'])

        connect('a', 'c', 'remove')
        expect(sourcesOf('c')).toEqual(['b'])

        connect('a', 'c', 'set')
        expect(sourcesOf('c')).toEqual(['a'])
    })

    // @lat: [[tests#Store#Wire edits expire the solution]]
    test('expires the solution and saves', () => {
        const onSaveDocument = jest.fn()
        store.setState({ callbacks: { onSaveDocument } })

        connect('a', 'c', 'set')

        expect(state().solution.flags.isExpired).toBe(true)
        expect(onSaveDocument).toHaveBeenCalledTimes(1)
    })
})

describe('controls', () => {
    test('adds in order, moves, and closes gaps on removal', () => {
        const order = () =>
            Object.values(state().document.controls.input)
                .sort((a, b) => a.order - b.order)
                .map((control) => [control.ref.nodeInstanceId, control.order])

        dispatch.addControl('input', 'a', 'in')
        dispatch.addControl('input', 'b', 'in')
        dispatch.addControl('input', 'c', 'in')
        dispatch.addControl('input', 'a', 'in')
        expect(order()).toEqual([['a', 0], ['b', 1], ['c', 2]])

        dispatch.moveControl('input', 'c', 'in', -1)
        expect(order()).toEqual([['a', 0], ['c', 1], ['b', 2]])

        dispatch.removeControl('input', 'a', 'in')
        expect(order()).toEqual([['c', 0], ['b', 1]])
    })
})

describe('saveDocument', () => {
    // @lat: [[tests#Store#Saves leave out provisional nodes]]
    test('leaves out nodes that have not been placed yet', () => {
        const saved: string[][] = []
        store.setState({
            callbacks: { onSaveDocument: ({ document }) => saved.push(Object.keys(document.nodes)) },
        })

        const status = { isEnabled: true, isVisible: true, isProvisional: true }
        dispatch.loadDocument(createDocument(createNode('a'), createNode('new', { status })))
        dispatch.addControl('input', 'a', 'in')

        expect(saved).toEqual([['a']])
    })
})

describe('rafBatcher', () => {
    let frames: (() => void)[] = []

    beforeEach(() => {
        frames = []
        globalThis.requestAnimationFrame = (callback) => frames.push(() => callback(0))
        globalThis.cancelAnimationFrame = () => {
            frames = []
        }
    })

    afterEach(() => {
        rafBatcher.flushSync()
    })

    // @lat: [[tests#Store#Updates apply once per frame]]
    test('applies the last update for each key, once per frame', () => {
        const listener = jest.fn()
        const unsubscribe = store.subscribe(listener)

        for (const x of [1, 2, 3]) {
            rafBatcher.schedule('cursor', (draft) => {
                draft.ui.cursor = { x, y: 0 }
            })
        }
        rafBatcher.schedule('zoom', (draft) => {
            draft.camera.zoom = 2
        })

        expect(frames).toHaveLength(1)
        expect(listener).not.toHaveBeenCalled()

        frames[0]()
        unsubscribe()

        expect(listener).toHaveBeenCalledTimes(1)
        expect(state().ui.cursor.x).toBe(3)
        expect(state().camera.zoom).toBe(2)
    })
})

// @lat: [[tests#Store#Showing a node changes nothing else]]
describe('revealNodes', () => {
    test('moves only the camera, and ignores nodes that are gone', () => {
        const onSaveDocument = jest.fn()
        dispatch.loadDocument(createDocument(createNode('a'), createNode('b', { position: { x: 5000, y: 3000 } })))
        dispatch.apply((draft) => {
            draft.callbacks = { onSaveDocument }
        })
        dispatch.selectNodes(['a'], 'set')
        const { document } = state()

        dispatch.revealNodes(['gone'])
        expect(state().camera.position).toEqual({ x: 0, y: 0 })

        dispatch.revealNodes(['b', 'gone'])
        expect(state().camera.position.x).toBeGreaterThan(4900)
        expect(state().registry.selection.nodes).toEqual(['a'])
        expect(state().document).toBe(document)
        expect(onSaveDocument).not.toHaveBeenCalled()
    })
})

// @lat: [[tests#Store#Nodes under a panel are out of view]]
test('revealNodes moves a node out from under a panel at the left', () => {
    dispatch.apply((draft) => {
        draft.camera.viewport = { width: 1000, height: 600 }
    })
    dispatch.loadDocument(createDocument(createNode('a', { position: { x: -450, y: 0 } })))
    dispatch.revealNodes(['a'])
    expect(state().camera.position.x).toBe(0)

    dispatch.apply((draft) => {
        draft.ui.sidebar.inset = 200
    })
    dispatch.revealNodes(['a'])
    // In the middle of the 800 pixels that are free: 600 from the left, which is 100 right of the centre.
    expect(state().camera.position.x).toBe(-400 - 100)
})

// @lat: [[tests#Store#Nodes fit beside the sidebar of a narrow canvas]]
test('revealNodes zooms out until the nodes fit beside a panel', () => {
    dispatch.loadDocument(createDocument(createNode('a'), createNode('b', { position: { x: 500, y: 0 } })))
    dispatch.apply((draft) => {
        draft.camera.viewport = { width: 640, height: 600 }
        draft.camera.position = { x: 300, y: 0 }
    })
    expect(areNodesInView(state(), ['a', 'b'])).toBe(true)

    dispatch.apply((draft) => {
        draft.ui.sidebar.inset = 232
        draft.camera.position.x -= 232
    })
    expect(areNodesInView(state(), ['a', 'b'])).toBe(false)

    dispatch.revealNodes(['a', 'b'])
    expect(state().camera.zoom).toBeLessThan(1)
    expect(areNodesInView(state(), ['a', 'b'])).toBe(true)
})

// @lat: [[tests#Instructions#Results stay for the next instruction]]
test('followInstruction adds the component, and the next one can connect it', () => {
    const onSaveDocument = jest.fn()
    const port = { name: 'A', nickName: 'A', description: '', typeName: 'number', keywords: [], isOptional: false, access: 'item' as const }
    const template: NodePen.NodeTemplate = {
        guid: 'add', name: 'Addition', nickName: 'Add', description: '', keywords: [], libraryName: '', category: 'Maths', subcategory: 'Operators', isObsolete: false, isHidden: false,
        inputs: [{ ...port, __order: 0, __direction: 'input' }], outputs: [{ ...port, __order: 0, __direction: 'output' }], toggles: [],
    }
    const list: NodePen.Instruction[] = [
        { id: '1', type: 'add', node: { id: 'new', templateId: 'add' } },
        { id: '2', type: 'connect', from: { id: 'a', templateId: 'test-template', index: 0 }, to: { id: 'new', templateId: 'add', index: 0 } },
    ]
    const follow = (item: NodePen.Instruction) => dispatch.apply((draft) => {
        followInstruction(draft, item, findInstructionNodes(list, draft.document.nodes, ['a']), { x: 300, y: 40 })
    })

    dispatch.loadTemplates([template])
    dispatch.loadDocument(createDocument(createNode('a')))
    dispatch.apply((draft) => {
        draft.callbacks = { onSaveDocument }
    })

    follow(list[0])
    expect(state().document.nodes['new'].position).toEqual({ x: 300, y: 40 })

    follow(list[1])
    expect(Object.values(state().document.nodes['new'].sources)).toEqual([[{ nodeInstanceId: 'a', portInstanceId: 'out' }]])
    expect(onSaveDocument).toHaveBeenCalledTimes(2)

    // Done already.
    follow(list[1])
    expect(onSaveDocument).toHaveBeenCalledTimes(2)
})

describe('arrangeNodes', () => {
    const wire = { in: [{ nodeInstanceId: 'a', portInstanceId: 'out' }] }
    const onSaveDocument = jest.fn()

    beforeEach(() => {
        onSaveDocument.mockClear()
        dispatch.loadDocument(createDocument(createNode('a'), createNode('b', { sources: wire }), createNode('c', { position: { x: 900, y: 900 } })))
        dispatch.apply((draft) => {
            draft.callbacks = { onSaveDocument }
        })
    })

    // @lat: [[tests#Arranging#Arranging saves once]]
    test('saves once, keeps the solution, and does nothing the second time', () => {
        const { isExpired } = state().solution.flags
        dispatch.arrangeNodes()

        expect(state().document.nodes['b'].position.x).toBeGreaterThan(state().document.nodes['a'].position.x + 100)
        expect(state().solution.flags.isExpired).toBe(isExpired)

        dispatch.arrangeNodes()
        expect(onSaveDocument).toHaveBeenCalledTimes(1)
    })

    // @lat: [[tests#Arranging#Only the selection moves]]
    test('moves only the selection when two or more nodes are selected', () => {
        dispatch.selectNodes(['a', 'b'], 'set')
        dispatch.arrangeNodes()
        expect(state().document.nodes['c'].position).toEqual({ x: 900, y: 900 })

        dispatch.selectNodes(['a'], 'set')
        dispatch.arrangeNodes()
        expect(state().document.nodes['c'].position).not.toEqual({ x: 900, y: 900 })
    })

    test('moves the camera only when the result is out of view', () => {
        const camera = () => state().camera
        dispatch.loadDocument(createDocument(createNode('a'), createNode('b', { sources: wire })))
        dispatch.arrangeNodes()
        expect(camera().position).toEqual({ x: 0, y: 0 })

        dispatch.loadDocument(createDocument(createNode('a', { position: { x: 5000, y: 3000 } }), createNode('b', { sources: wire, position: { x: 5000, y: 3000 } })))
        dispatch.arrangeNodes()
        expect(Math.abs(camera().position.x - 5050)).toBeLessThanOrEqual(1)
        expect(Math.abs(camera().position.y + 3025)).toBeLessThanOrEqual(1)
        expect(camera().anchor).toEqual(camera().position)
        expect(camera().zoom).toBe(1)
    })

    test('leaves a node alone that is still being placed', () => {
        const status = { isEnabled: true, isVisible: true, isProvisional: true }
        dispatch.loadDocument(createDocument(createNode('a'), createNode('b', { sources: wire }), createNode('c', { status })))
        dispatch.arrangeNodes()

        expect(state().document.nodes['c'].position).toEqual({ x: 0, y: 0 })
    })
})
