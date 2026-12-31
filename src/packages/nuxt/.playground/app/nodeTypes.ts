import {
    createInstance,
    createSingleValue,
    getNodeDimensions,
    getNodeTypeForTemplate,
    tryGetTemplate,
} from '@adaptive-network/nodepen-core'
import type {
    DataTree,
    Document,
    DocumentNode,
    DocumentSolutionData,
    NodeTemplate,
    PortTemplate,
} from '@adaptive-network/nodepen-core'
import templateData from '../../../../../dev/templates.json'

const createPort = (direction: 'input' | 'output', order: number, name: string): PortTemplate => ({
    __order: order,
    __direction: direction,
    name,
    nickName: name,
    description: '',
    typeName: 'data',
    keywords: [],
    isOptional: false,
})

/** These three are missing from the development templates. */
const createTemplate = (guid: string, name: string, inputs: string[]): NodeTemplate => ({
    guid,
    name,
    nickName: name,
    description: '',
    keywords: [],
    libraryName: 'Grasshopper',
    category: 'Maths',
    subcategory: 'Script',
    isObsolete: false,
    isHidden: false,
    inputs: inputs.map((input, i) => createPort('input', i, input)),
    outputs: [createPort('output', 0, 'R')],
    toggles: [],
})

export const templates: NodeTemplate[] = [
    ...(templateData as unknown as NodeTemplate[]),
    createTemplate('9df5e896-552d-4c8c-b9ca-4fc147ffa022', 'Expression', ['x', 'y']),
    createTemplate('b6ba1144-02d6-4a2d-b53c-ec62e290eeb7', 'C# Script', []),
    createTemplate('719467e6-7cf5-4848-99b0-c5dd57e5442c', 'Python 3 Script', []),
]

const branches = [['Ladybug', 'Pufferfish', 'Weaverbird'], ['0.25', '0.5', '0.75', '1.0']]

const tree: DataTree = {
    branches: branches.map((values, order) => ({
        order,
        path: `{0;${order}}`,
        values: values.map((value, i) => ({ type: 'string', description: value, order: i, value })),
    })),
    stats: { branchCount: 2, branchValueCountDomain: [3, 4], treeStructure: 'tree', valueCount: 7, valueTypes: ['string'] },
}

const createClusterNode = (inputs: string[], outputs: string[]): DocumentNode => {
    const template: NodeTemplate = {
        ...tryGetTemplate('cluster')!,
        inputs: inputs.map((name, i) => createPort('input', i, name)),
        outputs: outputs.map((name, i) => createPort('output', i, name)),
    }
    const node = createInstance(template)

    for (const [i, id] of [...Object.keys(node.inputs), ...Object.keys(node.outputs)].entries()) {
        node.portConfigurations[id]!.label = [...inputs, ...outputs][i]!
    }

    return { ...node, ...getNodeDimensions(node, template) }
}

/** One node or more of every type, with some of them wired up. */
export const createNodeTypes = (): Document => {
    const nodes: Document['nodes'] = {}
    const clusters: Document['clusters'] = {}

    const place = (node: DocumentNode, x: number, y: number): DocumentNode => {
        // Leaves room above for the messages.
        node.position = { x, y: y + 50 }
        nodes[node.instanceId] = node

        return node
    }

    const add = (guid: string, x: number, y: number): DocumentNode =>
        place(createInstance(templates.find((template) => template.guid.startsWith(guid))!), x, y)

    const connect = (from: DocumentNode, to: DocumentNode, input = 0): void => {
        to.sources[Object.keys(to.inputs)[input]!] = [
            { nodeInstanceId: from.instanceId, portInstanceId: Object.keys(from.outputs)[0]! },
        ]
    }

    const slider = add('57da07bd', 50, 50)
    slider.values.input = createSingleValue('7.25', 'number')

    const toggle = add('2e78987b', 50, 120)
    toggle.nodeConfiguration = { value: true }
    add('2e78987b', 190, 120)

    const swatch = add('9c53bac0', 330, 120)
    add('00027467', 50, 190)
    add('318dacd7', 50, 260).values.input = createSingleValue('0.3,0.65,0', 'point')

    const relay = add('b6236720', 300, 60)
    connect(slider, relay)

    const expression = add('9df5e896', 420, 40)
    expression.nodeConfiguration = { expression: 'sin(x) * 2 + y' }
    connect(relay, expression)
    const longExpression = add('9df5e896', 420, 160)
    longExpression.nodeConfiguration = { expression: 'sqrt(x ^ 2 + y ^ 2) / max(x, y)' }
    longExpression.status.isVisible = false

    const script = add('b6ba1144', 750, 40)
    connect(expression, script)
    add('719467e6', 750, 160)

    const linear = add('bc984576', 300, 280)
    const domain = { source: { min: 0, max: 1 }, target: { min: 0, max: 1 } }
    linear.nodeConfiguration = { graphType: 'linear', grips: [{ x: 0.2, y: 0.3 }, { x: 0.7, y: 0.6 }], domain }
    connect(relay, linear)
    const bezier = add('bc984576', 530, 280)
    bezier.nodeConfiguration = {
        graphType: 'bezier',
        grips: [{ x: 0, y: 0.1 }, { x: 0.6, y: 0.05 }, { x: 0.35, y: 0.9 }, { x: 1, y: 0.8 }],
        domain,
    }
    connect(linear, bezier)
    add('bc984576', 760, 280)

    const panel = add('59e0b89a', 50, 500)
    panel.nodeConfiguration = { textContent: 'Double-click to change this text', multilineData: false }
    const list = add('3ede854e', 290, 500)
    list.values.output = tree
    const table = add('59e0b89a', 480, 500)
    connect(list, table)

    const gradient = add('6da9f120', 720, 510)
    connect(slider, gradient, 2)

    const cluster = place(createClusterNode(['A', 'B'], ['Sum']), 1060, 40)
    clusters.a = {
        instanceId: 'a',
        ref: { documentId: 'other', versionId: 'v3' },
        meta: { documentName: 'Other script', documentThumbnailUrl: '', documentVersionIndex: 3 },
        nodeInstanceId: cluster.instanceId,
    }
    connect(script, cluster)
    const empty = place(createClusterNode([], []), 1320, 40)
    clusters.b = { instanceId: 'b', ref: null, meta: null, nodeInstanceId: empty.instanceId }

    const parameters = templates.filter((template) => getNodeTypeForTemplate(template) === 'generic-parameter')

    parameters.forEach((template, i) => {
        const node = place(createInstance(template), 1060 + Math.floor(i / 13) * 190, 200 + (i % 13) * 44)
        node.status.isVisible = i % 6 !== 5
    })
    connect(swatch, Object.values(nodes).at(-1)!)

    return {
        id: 'node-types',
        version: 1,
        nodes,
        groups: {},
        clusters,
        meta: { name: 'Node types' },
        controls: { input: {}, output: {} },
        settings: { units: 'mm' },
    }
}

/** A solution in which some nodes have a message, and the ports of a script can be added and removed. */
export const createSolution = (document: Document): DocumentSolutionData => {
    const levels: Record<string, 'error' | 'warning'> = { 'C# Script': 'error', 'Python 3 Script': 'warning', Point: 'warning' }

    const entries = Object.values(document.nodes).flatMap(({ instanceId, templateId }) => {
        const name = templates.find(({ guid }) => guid === templateId)?.name ?? ''
        const level = levels[name]
        const isScript = name.endsWith('Script')
        const canChange = { canAdd: Array<boolean>(9).fill(isScript), canRemove: Array<boolean>(9).fill(isScript) }

        if (!level) {
            return []
        }

        return [
            {
                nodeInstanceId: instanceId,
                nodeRuntimeData: { durationMs: 0, messages: [{ level, message: `This is a sample ${level}.` }] },
                nodeDynamicData: { ports: { input: canChange, output: canChange } },
                portSolutionData: {},
            },
        ]
    })

    return {
        solutionId: crypto.randomUUID(),
        solutionModelUrl: null,
        documentRuntimeData: { durationMs: 0 },
        nodeSolutionData: Object.fromEntries(entries.map((entry) => [entry.nodeInstanceId, entry])),
    }
}
