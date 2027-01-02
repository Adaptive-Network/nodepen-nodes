import type { Document, DocumentNode, Instruction, InstructionNode, InstructionPort, NodeTemplate, NodePortReference } from '@core/types'
import { newGuid } from '../common'
import { getNodePortTemplate } from '../ports/getNodePortTemplate'
import { createInstance } from '../templates'
import { getNodeTypeForTemplate } from '../templates/getNodeTypeForTemplate'

type Nodes = Document['nodes']

/** Which node of someone's own document each node in the instructions is, by the id in the instructions. */
export type InstructionNodes = ReadonlyMap<string, DocumentNode>

/** The nodes that an instruction needs to be there already. */
export const getInstructionNodes = (instruction: Instruction): InstructionNode[] => {
    switch (instruction.type) {
        case 'add':
            return []
        case 'click':
            return [instruction.node]
        case 'connect':
            return [instruction.from, instruction.to]
    }
}

// @lat: [[document#Instructions#Finding the nodes]]
/**
 * Finds the nodes that the instructions are about in someone's own copy of the script.
 *
 * The ones they were given have the same id. The ones they added have ids of their own, so those are found by their
 * component, in the order of the instructions. `initialNodeIds` are the nodes that were there from the start.
 */
export const findInstructionNodes = (
    instructions: readonly Instruction[],
    nodes: Nodes,
    initialNodeIds: Iterable<string>
): InstructionNodes => {
    const initial = new Set(initialNodeIds)
    const found = new Map<string, DocumentNode>()
    const taken = new Set<string>()
    const own = Object.values(nodes).filter(({ instanceId, status }) => !initial.has(instanceId) && !status.isProvisional)

    const find = ({ id, templateId }: InstructionNode): void => {
        if (found.has(id)) {
            return
        }

        const given = nodes[id]
        const node = given?.templateId === templateId && !given.status.isProvisional
            ? given
            : own.find((node) => node.templateId === templateId && !taken.has(node.instanceId))

        if (node) {
            found.set(id, node)
            taken.add(node.instanceId)
        }
    }

    // First what has its own id, so that no other node takes its place.
    const all = instructions.flatMap((instruction) =>
        instruction.type === 'add' ? [instruction.node] : getInstructionNodes(instruction)
    )

    all.filter(({ id }) => nodes[id]).forEach(find)
    all.forEach(find)

    return found
}

/** The id of the port in this copy of the node. */
export const findInstructionPort = (node: DocumentNode, { direction, index }: InstructionPort): string | undefined =>
    Object.entries(node[`${direction}s`]).find(([, order]) => order === index)?.[0]

/** Both ends of the wire that an instruction asks for, or null while one of its nodes is missing. */
export const findInstructionWire = (
    { from, to }: Extract<Instruction, { type: 'connect' }>,
    found: InstructionNodes
): { from: NodePortReference; to: NodePortReference } | null => {
    const source = found.get(from.id)
    const target = found.get(to.id)
    const output = source && findInstructionPort(source, { direction: 'output', index: from.index })
    const input = target && findInstructionPort(target, { direction: 'input', index: to.index })

    return output && input
        ? {
            from: { nodeInstanceId: source.instanceId, portInstanceId: output },
            to: { nodeInstanceId: target.instanceId, portInstanceId: input },
        }
        : null
}

/** Whether the document has the result of an instruction. A click leaves no trace, so this is never true for one. */
export const isInstructionDone = (instruction: Instruction, nodes: Nodes, found: InstructionNodes): boolean => {
    switch (instruction.type) {
        case 'add':
            return found.has(instruction.node.id)
        case 'click':
            return false
        case 'connect': {
            const wire = findInstructionWire(instruction, found)

            return !!wire && !!nodes[wire.to.nodeInstanceId]?.sources[wire.to.portInstanceId]?.some(
                ({ nodeInstanceId, portInstanceId }) =>
                    nodeInstanceId === wire.from.nodeInstanceId && portInstanceId === wire.from.portInstanceId
            )
        }
    }
}

/** Where to go on, for someone who comes back: after the last instruction in a row that has its result. */
export const getNextInstruction = (
    instructions: readonly Instruction[],
    nodes: Nodes,
    initialNodeIds: Iterable<string>
): number => {
    const found = findInstructionNodes(instructions, nodes, initialNodeIds)
    let next = 0

    for (const [i, instruction] of instructions.entries()) {
        if (isInstructionDone(instruction, nodes, found)) {
            next = i + 1
        } else if (instruction.type !== 'click') {
            break
        }
    }

    return next
}

const isSameEnd = (a: InstructionNode & { index: number }, b: InstructionNode & { index: number }): boolean =>
    a.id === b.id && a.index === b.index

/** The wires of a document, as the ends that an instruction has. */
const getWires = (nodes: Nodes): { from: InstructionNode & { index: number }; to: InstructionNode & { index: number } }[] =>
    Object.values(nodes).flatMap((node) =>
        Object.entries(node.sources).flatMap(([input, sources]) =>
            sources.flatMap(({ nodeInstanceId, portInstanceId }) => {
                const source = nodes[nodeInstanceId]
                const from = source?.outputs[portInstanceId]
                const to = node.inputs[input]

                return source && from !== undefined && to !== undefined
                    ? [{
                        from: { id: source.instanceId, templateId: source.templateId, index: from },
                        to: { id: node.instanceId, templateId: node.templateId, index: to },
                    }]
                    : []
            })
        )
    )

// @lat: [[document#Instructions#Recording]]
/**
 * What someone has to do to get from one document to the other: each new component, and its wires once both ends are
 * there. New components go from left to right. Only nodes and wires count, not values, removals or moves.
 */
export const getInstructionsBetween = (before: Document, after: Document): Instruction[] => {
    const old = getWires(before.nodes)
    const wires = getWires(after.nodes).filter(
        (wire) => !old.some(({ from, to }) => isSameEnd(from, wire.from) && isSameEnd(to, wire.to))
    )
    const added = Object.values(after.nodes)
        .filter(({ instanceId, status }) => !before.nodes[instanceId] && !status.isProvisional)
        .sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y)

    const waiting = new Set(added.map(({ instanceId }) => instanceId))

    const takeWires = (): Instruction[] => {
        const ready = wires.filter(({ from, to }) => !waiting.has(from.id) && !waiting.has(to.id))

        ready.forEach((wire) => wires.splice(wires.indexOf(wire), 1))

        return ready.map((wire) => ({ id: newGuid(), type: 'connect', ...wire }))
    }

    return [
        ...takeWires(),
        ...added.flatMap(({ instanceId, templateId, position }): Instruction[] => {
            waiting.delete(instanceId)

            return [
                { id: newGuid(), type: 'add', node: { id: instanceId, templateId }, position: { ...position } },
                ...takeWires(),
            ]
        }),
    ]
}

/** Follows the instructions in a copy of the document, in which the added nodes have the ids of the instructions. */
export const applyInstructions = (
    document: Document,
    instructions: readonly Instruction[],
    templates: readonly NodeTemplate[]
): Document => {
    const nodes: Nodes = structuredClone(document.nodes)

    for (const instruction of instructions) {
        if (instruction.type === 'add') {
            const { node: { id, templateId }, position } = instruction
            const template = templates.find(({ guid }) => guid === templateId)

            if (template && !nodes[id]) {
                const node = createInstance(template)
                nodes[id] = { ...node, instanceId: id, position: { ...(position ?? node.position) } }
            }
        } else if (instruction.type === 'connect') {
            // Only by id: here, every node has the one of its instruction.
            const found = new Map(Object.entries(nodes))
            const wire = findInstructionWire(instruction, found)

            if (wire && !isInstructionDone(instruction, nodes, found)) {
                const { sources } = nodes[wire.to.nodeInstanceId]
                sources[wire.to.portInstanceId] = [...(sources[wire.to.portInstanceId] ?? []), wire.from]
            }
        }
    }

    return { ...document, nodes }
}

/** The names for an instruction in a sentence. A port has no name where the node has only one. */
export type InstructionNames = { node: string; port?: string }

/** What a node and its port are called, also when the node isn't there yet. */
export const getInstructionNames = (
    { id, templateId }: InstructionNode,
    port: InstructionPort | undefined,
    found: InstructionNodes,
    templates: Readonly<Record<string, NodeTemplate>>
): InstructionNames => {
    const template = templates[templateId]
    const node = found.get(id)
    const name = { node: template?.name ?? 'a component' }

    if (!port || !template) {
        return name
    }

    const portId = node && findInstructionPort(node, port)
    const label = portId && node.portConfigurations[portId]?.label

    if (label) {
        return { ...name, port: label }
    }

    switch (getNodeTypeForTemplate(template)) {
        case 'generic-node':
        case 'expression':
        case 'script':
        case 'color-gradient': {
            const portTemplate = (portId && getNodePortTemplate(node, template, portId, port.direction))
                || template[`${port.direction}s`][port.index]

            // The canvas shows the short name, and the long one says what it is.
            return portTemplate
                ? { ...name, port: portTemplate.nickName && portTemplate.nickName !== portTemplate.name ? `${portTemplate.name} (${portTemplate.nickName})` : portTemplate.name }
                : name
        }
        default:
            return name
    }
}

/** A sentence that says what to do, unless the instruction has a text of its own. */
export const getInstructionText = (
    instruction: Instruction,
    found: InstructionNodes,
    templates: Readonly<Record<string, NodeTemplate>>
): string => {
    if (instruction.text) {
        return instruction.text
    }

    const getEnd = (node: InstructionNode, port: InstructionPort): string => {
        const names = getInstructionNames(node, port, found, templates)

        return names.port ? `${names.port} of ${names.node}` : names.node
    }

    switch (instruction.type) {
        case 'add': {
            const { node } = getInstructionNames(instruction.node, undefined, found, templates)

            return instruction.via === 'search'
                ? `Double-click the canvas, search for ${node} and add it`
                : `Drag ${node} onto the canvas`
        }
        case 'click': {
            const { node, port } = instruction

            return port
                ? `Click the ${port.direction} ${getInstructionNames(node, port, found, templates).port ? '' : 'of '}${getEnd(node, port)}`
                : `Click ${getInstructionNames(node, undefined, found, templates).node}`
        }
        case 'connect': {
            const { from, to } = instruction

            return `Drag a wire from ${getEnd(from, { direction: 'output', index: from.index })} to ${getEnd(to, { direction: 'input', index: to.index })}`
        }
    }
}
