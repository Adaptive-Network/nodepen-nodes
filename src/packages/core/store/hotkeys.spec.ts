import { beforeEach, describe, expect, jest, test } from '@jest/globals'
import type * as NodePen from '@core/types'
import { handleHotkeyDown, store } from '@core'
import { initialState } from './state'

const createNode = (instanceId: string, sources: NodePen.NodePortReference[] = []): NodePen.DocumentNode => ({
    instanceId,
    templateId: 'test-template',
    position: { x: 0, y: 0 },
    status: { isEnabled: true, isVisible: true, isProvisional: false },
    dimensions: { width: 100, height: 50 },
    anchors: { labelDeltaX: { dx: 50, dy: 0 } },
    sources: { in: sources },
    values: {},
    inputs: { in: 0 },
    outputs: { out: 0 },
    portConfigurations: {},
})

const state = () => store.getState()
const { dispatch } = store.getState()

const press = (key: string, modifiers: Partial<KeyboardEvent> = {}) =>
    handleHotkeyDown({ key, ctrlKey: false, metaKey: false, shiftKey: false, preventDefault: () => {}, ...modifiers } as KeyboardEvent)

beforeEach(() => {
    store.setState(initialState)
    dispatch.loadDocument({
        ...initialState.document,
        id: 'test-document',
        nodes: { a: createNode('a'), b: createNode('b', [{ nodeInstanceId: 'a', portInstanceId: 'out' }]) },
        groups: { g: { color: '#000000', items: { nodes: ['a', 'b'] } } },
    })
})

describe('handleHotkeyDown', () => {
    test('Delete removes a node, its wires and its place in a group', () => {
        dispatch.selectNodes(['a'], 'set')
        press('Delete')

        expect(Object.keys(state().document.nodes)).toEqual(['b'])
        expect(state().document.nodes['b'].sources['in']).toEqual([])
        expect(state().document.groups['g'].items.nodes).toEqual(['b'])
    })

    test('Ctrl+G groups the selection and saves', () => {
        const onSaveDocument = jest.fn()
        dispatch.apply((draft) => {
            draft.callbacks = { onSaveDocument }
        })
        dispatch.selectNodes(['a', 'b'], 'set')
        press('g', { ctrlKey: true })

        expect(Object.values(state().document.groups).map((group) => group.items.nodes)).toEqual([['a', 'b'], ['a', 'b']])
        expect(onSaveDocument).toHaveBeenCalledTimes(1)
    })

    // @lat: [[tests#Store#Read-only shortcuts]]
    test('only shortcuts that leave the document alone work when editing is off', () => {
        dispatch.apply((draft) => {
            draft.app.flags.isEditable = false
        })
        dispatch.selectNodes(['a'], 'set')
        press('Delete')
        expect(Object.keys(state().document.nodes)).toEqual(['a', 'b'])

        press('Escape')
        expect(state().registry.selection.nodes).toEqual([])
    })
})
