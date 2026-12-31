import { beforeEach, describe, expect, test } from '@jest/globals'
import type * as NodePen from '@core/types'
import { createInstance, getNodePortTemplate, getPortTemplate, store } from '@core'
import { initialState } from '@core/store/state'

const createPort = (order: number, name: string, typeName: string): NodePen.PortTemplate => ({
    __order: order,
    __direction: 'input',
    name,
    nickName: name[0],
    description: `The ${name}`,
    typeName,
    keywords: [],
    isOptional: false,
})

const template: NodePen.NodeTemplate = {
    guid: 'test-template',
    name: 'Test',
    nickName: 'Test',
    description: '',
    keywords: [],
    libraryName: '',
    category: 'Sets',
    subcategory: '',
    isObsolete: false,
    isHidden: false,
    inputs: [createPort(0, 'Curve', 'curve'), createPort(1, 'Number', 'number'), createPort(2, 'Point', 'point')],
    outputs: [],
    toggles: [],
}

const { dispatch } = store.getState()
const getDocument = () => store.getState().document
const getNode = () => getDocument().nodes['node']

/** The inputs in order, as the editor describes them. */
const getInputs = () =>
    Object.entries(getNode().inputs)
        .sort(([, a], [, b]) => a - b)
        .map(([portInstanceId]) => {
            const port = getNodePortTemplate(getNode(), template, portInstanceId, 'input')
            const ref = { nodeInstanceId: 'node', portInstanceId, direction: 'input' as const }

            expect(getPortTemplate(getDocument(), [template], ref)).toEqual(port)
            return [port?.name, port?.typeName]
        })

const configureInput = (index: number, configuration: Partial<NodePen.PortConfiguration>) =>
    dispatch.apply((state) => {
        const node = state.document.nodes['node']
        const id = Object.keys(node.inputs).find((id) => node.inputs[id] === index)!
        node.portConfigurations[id] = { ...node.portConfigurations[id], ...configuration }
    })

beforeEach(() => {
    store.setState({ ...initialState, templates: { [template.guid]: template } })
    dispatch.loadDocument({
        ...initialState.document,
        id: 'test-document',
        nodes: { node: { ...createInstance(template), instanceId: 'node' } },
    })
})

describe('getNodePortTemplate', () => {
    // @lat: [[tests#Store#Ports keep their template]]
    test('later ports keep their template when one before them is removed', () => {
        dispatch.removeParameter('node', 'input', 1)
        expect(getInputs()).toEqual([['Curve', 'curve'], ['Point', 'point']])

        dispatch.removeParameter('node', 'input', 0)
        expect(getInputs()).toEqual([['Point', 'point']])
    })

    test('later ports keep their template when one is added before them', () => {
        dispatch.addParameter('node', 'input', 1)
        expect(getInputs()).toEqual([['Curve', 'curve'], [' ', 'data'], ['Number', 'number'], ['Point', 'point']])
    })

    test('an added port does not take the template of a removed one', () => {
        dispatch.removeParameter('node', 'input', 2)
        dispatch.addParameter('node', 'input', 2)
        configureInput(2, { label: 'Rail', typeName: 'line' })

        expect(getInputs()).toEqual([['Curve', 'curve'], ['Number', 'number'], ['Rail', 'line']])
    })

    test('ports go by their order until one is added or removed, and the document stays as it was', () => {
        expect(getInputs()).toEqual([['Curve', 'curve'], ['Number', 'number'], ['Point', 'point']])
        expect(JSON.stringify(getDocument())).not.toContain('templateIndex')
    })

    test('a port that was added before the index was recorded is still recognised', () => {
        dispatch.addParameter('node', 'input', 1)
        dispatch.apply((state) => {
            for (const configuration of Object.values(state.document.nodes['node'].portConfigurations)) {
                delete configuration.templateIndex
            }
        })

        dispatch.removeParameter('node', 'input', 0)

        expect(getInputs()).toEqual([[' ', 'data'], ['Number', 'number'], ['Point', 'point']])
    })

    test('an app may replace the whole configuration of an added port', () => {
        dispatch.addParameter('node', 'input', 1)
        dispatch.apply((state) => {
            const node = state.document.nodes['node']
            const id = Object.keys(node.inputs).find((id) => node.inputs[id] === 1)!
            node.portConfigurations[id] = { label: 'Rail', flags: [] }
        })

        expect(getInputs()).toEqual([['Curve', 'curve'], ['Rail', 'data'], ['Number', 'number'], ['Point', 'point']])
    })
})
