import { beforeEach, describe, expect, it, vi } from 'vitest'
import { initialState, store } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { getMenuEntries } from './menuEntries'
import type { MenuEntry } from './menuEntries'

const createNode = (instanceId: string): DocumentNode => ({
    instanceId,
    templateId: 'test-template',
    position: { x: 0, y: 0 },
    status: { isEnabled: true, isVisible: true, isProvisional: false },
    dimensions: { width: 100, height: 50 },
    anchors: { labelDeltaX: { dx: 50, dy: 0 } },
    sources: {},
    values: {},
    inputs: {},
    outputs: {},
    portConfigurations: {},
})

const { apply, loadDocument, selectNodes } = store.getState().dispatch
const onSaveDocument = vi.fn()
const open = vi.fn()

const getDocument = () => store.getState().document
const getGroup = (): MenuEntry[] | null => getMenuEntries({ type: 'group', id: 'g' }, open)

const choose = (entries: MenuEntry[] | null, label: string): void => {
    const entry = entries?.find((entry) => entry.type === 'item' && entry.label === label)

    if (entry?.type !== 'item') {
        throw new Error(`No item "${label}"`)
    }

    entry.onSelect()
}

describe('getMenuEntries', () => {
    beforeEach(() => {
        store.setState(initialState)
        loadDocument({
            ...initialState.document,
            nodes: { a: createNode('a'), b: createNode('b'), c: createNode('c') },
            groups: { g: { instanceId: 'g', color: '#000000', items: { nodes: ['a', 'b'], groups: [] } } } as never,
        })
        apply((state) => {
            state.callbacks = { onSaveDocument }
        })
        onSaveDocument.mockClear()
        open.mockClear()
    })

    it('has no menu for something that is gone', () => {
        expect(getMenuEntries({ type: 'group', id: 'gone' }, open)).toBeNull()
        expect(getMenuEntries({ type: 'node', id: 'gone' }, open)).toBeNull()
        expect(getMenuEntries({ type: 'options', id: 'gone' }, open)).toBeNull()
    })

    it('hides and shows the selection, and saves it', () => {
        selectNodes(['a', 'c'], 'set')
        choose(getMenuEntries({ type: 'canvas' }, open), 'Hide selection')

        expect(Object.values(getDocument().nodes).map(({ status }) => status.isVisible)).toEqual([false, true, false])
        expect(onSaveDocument).toHaveBeenCalled()
    })

    it('arranges the selection, or everything when fewer than two nodes are selected', () => {
        selectNodes(['a', 'b'], 'set')
        choose(getMenuEntries({ type: 'canvas' }, open), 'Arrange selection')
        expect(getDocument().nodes.a!.position).not.toEqual(getDocument().nodes.b!.position)
        expect(getDocument().nodes.c!.position).toEqual({ x: 0, y: 0 })

        selectNodes(['a'], 'set')
        choose(getMenuEntries({ type: 'canvas' }, open), 'Arrange all')
        expect(getDocument().nodes.c!.position).not.toEqual({ x: 0, y: 0 })
    })

    it('adds the selection to a group, without repeats', () => {
        selectNodes(['b', 'c'], 'set')
        choose(getGroup(), 'Add to group')

        expect(getDocument().groups.g!.items.nodes).toEqual(['a', 'b', 'c'])
    })

    // @lat: [[tests#Nuxt layer#Menus act on the current selection]]
    it('uses the selection of the moment you choose, not of when the menu opened', () => {
        const entries = getGroup()
        selectNodes(['c'], 'set')
        choose(entries, 'Add to group')

        expect(getDocument().groups.g!.items.nodes).toEqual(['a', 'b', 'c'])
    })

    it('removes a group when nothing is left in it', () => {
        selectNodes(['a'], 'set')
        choose(getGroup(), 'Remove from group')
        expect(getDocument().groups.g!.items.nodes).toEqual(['b'])

        selectNodes(['b'], 'set')
        choose(getGroup(), 'Remove from group')
        expect(getDocument().groups.g).toBeUndefined()
        expect(getDocument().nodes.b).toBeDefined()
    })

    it('opens the colour form for a group', () => {
        choose(getGroup(), 'Pick color')

        expect(open).toHaveBeenCalledWith({ type: 'form', form: 'color', id: 'g' })
    })
})
