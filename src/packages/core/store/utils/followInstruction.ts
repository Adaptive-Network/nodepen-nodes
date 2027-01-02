import type { DocumentNode, Instruction } from '@core/types'
import { findInstructionWire, isInstructionDone } from '@core/utils/instructions/instructions'
import type { InstructionNodes } from '@core/utils/instructions/instructions'
import { createInstance } from '@core/utils/templates'
import type { NodesAppState } from '../state'
import { expireSolution } from './expireSolution'
import { addDocumentNode } from './nodes'

// @lat: [[document#Instructions#Following one]]
/**
 * Does an instruction for the user, as one save: adds its component at `position`, or draws its wire. Does nothing when
 * it is done already, and for what it can't do, such as a click.
 */
export const followInstruction = (
    state: NodesAppState,
    instruction: Instruction,
    found: InstructionNodes,
    position: DocumentNode['position']
): void => {
    const { nodes } = state.document

    if (!state.app.flags.isEditable || isInstructionDone(instruction, nodes, found)) {
        return
    }

    if (instruction.type === 'add') {
        const { id, templateId } = instruction.node
        const template = state.templates[templateId]

        if (!template || template.isLocked) {
            return
        }

        const node = createInstance(template, state.ui.preferences)

        // With the id of the instruction, it can't be taken for another one of the same component.
        addDocumentNode(state, { ...node, instanceId: nodes[id] ? node.instanceId : id, position: { ...position } })
        expireSolution(state)
    } else if (instruction.type === 'connect') {
        const wire = findInstructionWire(instruction, found)

        if (wire) {
            const { sources } = nodes[wire.to.nodeInstanceId]
            sources[wire.to.portInstanceId] = [...(sources[wire.to.portInstanceId] ?? []), wire.from]
            expireSolution(state)
        }
    }
}
