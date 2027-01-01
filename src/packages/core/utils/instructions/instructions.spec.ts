import { describe, expect, test } from '@jest/globals'
import type { Document, DocumentNode, Instruction, NodeTemplate } from '@core/types'
import { initialState } from '@core/store/state'
import {
    applyInstructions,
    findInstructionNodes,
    getInstructionsBetween,
    getInstructionText,
    getNextInstruction,
    isInstructionDone,
} from './instructions'

const port = (name: string, order: number, direction: 'input' | 'output') => ({
    __order: order, __direction: direction, name, nickName: name[0], description: '', typeName: 'number', keywords: [], isOptional: false, access: 'item' as const,
})

const template = (guid: string, name: string): NodeTemplate => ({
    guid, name, nickName: name, description: '', keywords: [], libraryName: '', category: 'Maths', subcategory: 'Operators', isObsolete: false, isHidden: false,
    inputs: [port('First', 0, 'input'), port('Second', 1, 'input')], outputs: [port('Result', 0, 'output')], toggles: [],
})

const templates = [template('add', 'Addition'), template('mul', 'Multiplication')]
const byId = Object.fromEntries(templates.map((item) => [item.guid, item]))

/** Port ids hold the node's id, as real ones differ for every copy. */
const createNode = (instanceId: string, templateId: string, sources: Record<number, string> = {}, x = 0): DocumentNode => ({
    instanceId, templateId, position: { x, y: 0 },
    status: { isEnabled: true, isVisible: true, isProvisional: false },
    dimensions: { width: 100, height: 50 }, anchors: { labelDeltaX: { dx: 50, dy: 0 } }, values: {}, portConfigurations: {},
    inputs: { [`${instanceId}-0`]: 0, [`${instanceId}-1`]: 1 }, outputs: { [`${instanceId}-out`]: 0 },
    sources: Object.fromEntries([0, 1].map((i) => [`${instanceId}-${i}`, sources[i] ? [{ nodeInstanceId: sources[i], portInstanceId: `${sources[i]}-out` }] : []])),
})

const createDocument = (...nodes: DocumentNode[]): Document => ({
    ...initialState.document, nodes: Object.fromEntries(nodes.map((node) => [node.instanceId, node])),
})

const start = createDocument(createNode('a', 'add'), createNode('extra', 'mul'))
const finished = createDocument(
    createNode('a', 'add'), createNode('extra', 'mul'),
    createNode('y', 'mul', { 0: 'x' }, 400), createNode('x', 'mul', { 1: 'a' }, 200)
)
const recorded = getInstructionsBetween(start, finished)
const initial = Object.keys(start.nodes)

const summary = (instructions: Instruction[]) => instructions.map((item) =>
    item.type === 'add' ? `add ${item.node.id}` : item.type === 'connect' ? `${item.from.id} to ${item.to.id}.${item.to.index}` : 'click'
)

describe('instructions', () => {
    test('says how to add a component', () => {
        const add: Instruction = { id: '1', type: 'add', node: { id: 'x', templateId: 'mul' } }

        expect(getInstructionText(add, new Map(), byId)).toBe('Drag Multiplication onto the canvas')
        expect(getInstructionText({ ...add, via: 'search' }, new Map(), byId)).toBe('Double-click the canvas, search for Multiplication and add it')
    })

    // @lat: [[tests#Instructions#Wires come after both of their nodes]]
    test('records new nodes from left to right, and each wire once both ends are there', () => {
        expect(summary(recorded)).toEqual(['add x', 'a to x.1', 'add y', 'x to y.0'])
    })

    test('following them gives the finished script', () => {
        const followed = applyInstructions(start, recorded, templates)

        expect(getInstructionsBetween(followed, finished)).toEqual([])
        expect(Object.keys(start.nodes)).toEqual(initial)
    })

    // @lat: [[tests#Instructions#Added nodes are found by their component]]
    test('finds a node that someone added under another id, and not one that was there already', () => {
        expect(findInstructionNodes(recorded, start.nodes, initial).has('x')).toBe(false)

        const own = createDocument(...Object.values(start.nodes), createNode('mine', 'mul'))
        const found = findInstructionNodes(recorded, own.nodes, initial)

        expect(found.get('x')?.instanceId).toBe('mine')
        // The second one still has to come.
        expect(found.has('y')).toBe(false)
        expect(found.get('a')?.instanceId).toBe('a')
    })

    // @lat: [[tests#Instructions#Only the right wire counts]]
    test('a wire counts only between the right ports', () => {
        const done = (sources: Record<number, string>) => {
            const { nodes } = createDocument(...Object.values(start.nodes), createNode('mine', 'mul', sources))

            return isInstructionDone(recorded[1], nodes, findInstructionNodes(recorded, nodes, initial))
        }

        expect(done({})).toBe(false)
        expect(done({ 0: 'a' })).toBe(false)
        expect(done({ 1: 'extra' })).toBe(false)
        expect(done({ 1: 'a' })).toBe(true)
    })

    // @lat: [[tests#Instructions#Coming back goes on where you were]]
    test('goes on after what is done, and passes a click only when something after it is done', () => {
        const click: Instruction = { id: 'c', type: 'click', node: { id: 'a', templateId: 'add' } }
        const list = [click, ...recorded]
        const own = createDocument(...Object.values(start.nodes), createNode('mine', 'mul', { 1: 'a' }))

        expect(getNextInstruction(list, start.nodes, initial)).toBe(0)
        expect(getNextInstruction(list, own.nodes, initial)).toBe(3)
        expect(getNextInstruction(list, finished.nodes, initial)).toBe(5)
    })

    test('describes the action, unless there is a text', () => {
        const found = findInstructionNodes(recorded, finished.nodes, initial)

        expect(getInstructionText(recorded[0], found, byId)).toBe('Drag Multiplication onto the canvas')
        expect(getInstructionText(recorded[1], found, byId)).toBe('Drag a wire from Result (R) of Addition to Second (S) of Multiplication')
        expect(getInstructionText({ id: 'c', type: 'click', node: { id: 'a', templateId: 'add' }, port: { direction: 'output', index: 0 } }, found, byId)).toBe('Click the output Result (R) of Addition')
        expect(getInstructionText({ ...recorded[0], text: 'Your turn' }, found, byId)).toBe('Your turn')
    })
})
