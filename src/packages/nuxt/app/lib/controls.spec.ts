import { beforeEach, describe, expect, it } from 'vitest'
import { COMPONENTS, initialState, store, tryCreateSingleValue } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { getControlEditor, getControlText, getControlType, getPortValues } from './controls'

const node = (templateId: string, rest: Partial<DocumentNode> = {}) =>
    ({ instanceId: 'n', templateId, values: {}, inputs: { in: 0 }, outputs: {}, portConfigurations: {}, ...rest }) as unknown as DocumentNode

const template = (guid: string, typeName: string) =>
    ({ guid, name: guid, category: 'Params', subcategory: 'Primitive', inputs: [{ name: 'In', typeName }], outputs: [] }) as unknown as NodeTemplate

const { apply, loadTemplates } = store.getState().dispatch

const setNode = (next: DocumentNode) => apply((state) => {
    state.document.nodes = { n: next }
})

beforeEach(() => {
    store.setState(initialState)
    loadTemplates([
        template('number', 'number'),
        template(COMPONENTS.GH.NUMBER_SLIDER, 'number'),
        template(COMPONENTS.GH.BOOLEAN_TOGGLE, 'boolean'),
    ])
})

describe('getPortValues', () => {
    it('prefers what the solution says over what the user set', () => {
        const set = tryCreateSingleValue('1', 'number')!
        const solved = tryCreateSingleValue('2', 'number')!

        setNode(node('number', { values: { in: set } }))
        expect(getPortValues(store.getState(), 'n', 'in')).toEqual(set)

        apply((state) => {
            state.solution.data = { nodeSolutionData: { n: { portSolutionData: { in: { dataTree: solved } } } } } as never
        })
        expect(getPortValues(store.getState(), 'n', 'in')).toEqual(solved)
    })
})

describe('getControlType and getControlEditor', () => {
    it('go by the port when there is no value yet', () => {
        const number = node('number')

        setNode(number)
        expect(getControlType(store.getState(), 'n', 'in')).toBe('number')
        expect(getControlEditor(number, 'number')).toBe('text')
    })

    it('go by the node when it has an editor of its own', () => {
        expect(getControlEditor(node(COMPONENTS.GH.NUMBER_SLIDER), 'number')).toBe('slider')
        expect(getControlEditor(node(COMPONENTS.GH.BOOLEAN_TOGGLE), 'boolean')).toBe('toggle')
    })

    it('leave a value that nobody can type as it is', () => {
        expect(getControlEditor(node('number'), 'field')).toBeNull()
    })
})

describe('getControlText', () => {
    it('is empty without a value', () => {
        expect(getControlText(node('number'), null, 'text')).toBe('')
    })

    it('writes one value in full', () => {
        expect(getControlText(node('number'), tryCreateSingleValue('12.5', 'number') ?? null, 'text')).toBe('12.5')
        expect(getControlText(node('number'), tryCreateSingleValue('true', 'boolean') ?? null, 'boolean')).toBe('True')
    })
})
