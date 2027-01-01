import { describe, expect, test } from '@jest/globals'
import type * as NodePen from '@core/types'
import { getArrangedPositions } from './getArrangedPositions'

const createNode = (instanceId: string, sources: string[] = [], position = { x: 0, y: 0 }): NodePen.DocumentNode => ({
    instanceId,
    templateId: 'test-template',
    position,
    status: { isEnabled: true, isVisible: true, isProvisional: false },
    dimensions: { width: 100, height: 50 },
    anchors: { labelDeltaX: { dx: 50, dy: 0 } },
    sources: Object.fromEntries(sources.map((id, i) => [`in-${i}`, [{ nodeInstanceId: id, portInstanceId: 'out' }]])),
    values: {},
    inputs: Object.fromEntries(sources.map((_, i) => [`in-${i}`, i])),
    outputs: { out: 0 },
    portConfigurations: {},
})

const createDocument = (nodes: NodePen.DocumentNode[], groups: Record<string, string[]> = {}) => ({
    nodes: Object.fromEntries(nodes.map((node) => [node.instanceId, node])),
    groups: Object.fromEntries(Object.entries(groups).map(([id, nodes]) => [id, { color: '#000000', items: { nodes } }])),
})

type Box = { left: number; top: number; right: number; bottom: number }

const overlaps = (a: Box, b: Box): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

const getBox = (positions: ReturnType<typeof getArrangedPositions>, ids: string[], padding = 0): Box => ({
    left: Math.min(...ids.map((id) => positions[id].x)) - padding,
    top: Math.min(...ids.map((id) => positions[id].y)) - padding,
    right: Math.max(...ids.map((id) => positions[id].x + 100)) + padding,
    bottom: Math.max(...ids.map((id) => positions[id].y + 50)) + padding,
})

describe('getArrangedPositions', () => {
    // @lat: [[tests#Arranging#Wires run from left to right]]
    test('places every node to the right of its sources, without overlaps', () => {
        const ids = ['a', 'b', 'c', 'd', 'e']
        const document = createDocument([createNode('d', ['c', 'a']), createNode('c', ['a', 'b']), createNode('a'), createNode('b'), createNode('e')])
        const positions = getArrangedPositions(document)

        expect(positions.c.x).toBeGreaterThan(positions.a.x + 100)
        expect(positions.c.x).toBeGreaterThan(positions.b.x + 100)
        expect(positions.d.x).toBeGreaterThan(positions.c.x + 100)

        for (const [i, a] of ids.entries()) {
            for (const b of ids.slice(i + 1)) {
                expect(overlaps(getBox(positions, [a]), getBox(positions, [b]))).toBe(false)
            }
        }
    })

    // @lat: [[tests#Arranging#Sources follow the order of the ports]]
    test('puts sources in the order of the ports that they feed', () => {
        const sources = ['a', 'b', 'c', 'd']
        const node = createNode('z', ['d', 'b', 'a', 'c'])
        node.anchors = { ...node.anchors, ...Object.fromEntries([0, 1, 2, 3].map((i) => [`in-${i}`, { dx: 0, dy: 10 + i * 10 }])) }
        const positions = getArrangedPositions(createDocument([...sources.map((id) => createNode(id)), node], { g: sources }))

        expect(sources.sort((a, b) => positions[a].y - positions[b].y)).toEqual(['d', 'b', 'a', 'c'])
    })

    // @lat: [[tests#Arranging#Groups stay apart]]
    test('keeps other nodes out of a group, also with nested and overlapping groups', () => {
        const nodes = [
            createNode('a'), createNode('b'), createNode('c', ['a', 'b']), createNode('d', ['a']),
            createNode('e', ['c', 'd']), createNode('f', ['d', 'b']), createNode('g', ['e', 'f']),
        ]
        const positions = getArrangedPositions(createDocument(nodes, { outer: ['a', 'c', 'd'], inner: ['c', 'd'], other: ['e', 'f'] }))

        for (const [members, rest] of [[['a', 'c', 'd'], ['b', 'e', 'f', 'g']], [['c', 'd'], ['a', 'b', 'e', 'f', 'g']], [['e', 'f'], ['a', 'b', 'c', 'd', 'g']]]) {
            for (const id of rest) {
                expect(overlaps(getBox(positions, members, 24), getBox(positions, [id]))).toBe(false)
            }
        }

        expect(Object.keys(getArrangedPositions(createDocument(nodes, { one: ['a', 'b'], two: ['b', 'c'], gone: ['x'], empty: [] })))).toHaveLength(7)
    })

    // @lat: [[tests#Arranging#Arranging twice changes nothing]]
    test('gives the same result the second time, around the same middle', () => {
        const nodes = [createNode('a', [], { x: 1003, y: -200 }), createNode('b', ['a'], { x: 400, y: 81 }), createNode('c', ['a', 'b'], { x: 0, y: 7 })]
        const first = getArrangedPositions(createDocument(nodes))
        const second = getArrangedPositions(createDocument(nodes.map((node) => ({ ...node, position: first[node.instanceId] }))))
        const { left, right } = getBox(first, ['a', 'b', 'c'])

        expect(second).toEqual(first)
        expect(Math.abs((left + right) / 2 - (1103 / 2))).toBeLessThanOrEqual(1)
    })

    test('only looks at the given nodes', () => {
        const document = createDocument([createNode('a'), createNode('b', ['a']), createNode('c', ['b'])], { g: ['a', 'c'] })

        expect(Object.keys(getArrangedPositions(document, ['b', 'c']))).toEqual(['b', 'c'])
        expect(getArrangedPositions(document, [])).toEqual({})
    })

    test('survives wires in a circle', () => {
        const positions = getArrangedPositions(createDocument([createNode('a', ['b', 'a']), createNode('b', ['a'])]))

        expect(Object.values(positions).every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true)
    })
})
