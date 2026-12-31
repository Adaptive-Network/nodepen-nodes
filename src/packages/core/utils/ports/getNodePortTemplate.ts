import type * as NodePen from '@core/types'
import { getPortTemplateFromConfiguration } from './getPortTemplateFromConfiguration'

type PortDirection = 'input' | 'output'

/** Which of its template's ports a port is, or `null` for a port that the user added. */
const getTemplateIndex = (node: NodePen.DocumentNode, portInstanceId: string, direction: PortDirection): number | null => {
    const getRecorded = (id: string) => node.portConfigurations[id]?.templateIndex

    const recorded = getRecorded(portInstanceId)

    if (recorded !== undefined) {
        return recorded
    }

    // Once ports were added or removed, their order says nothing about the template.
    const isRecorded = Object.keys(node[`${direction}s`]).some((id) => getRecorded(id) !== undefined)

    return isRecorded ? null : node[`${direction}s`][portInstanceId]
}

/**
 * The template of one of a component's ports. A port that the user added has none, so it is described by its configuration.
 * Gives `null` for a port that the template doesn't have.
 */
export const getNodePortTemplate = (
    node: NodePen.DocumentNode,
    template: NodePen.NodeTemplate,
    portInstanceId: string,
    direction: PortDirection
): NodePen.PortTemplate | null => {
    const index = getTemplateIndex(node, portInstanceId, direction)

    return index === null
        ? getPortTemplateFromConfiguration(node, portInstanceId, direction)
        : template[`${direction}s`][index] ?? null
}

/**
 * Records which template port each port is, in the node that you pass in. Call it before adding or removing a port,
 * because after that the order no longer says so.
 */
export const recordTemplateIndices = (node: NodePen.DocumentNode, direction: PortDirection): void => {
    const configurations = Object.entries(node[`${direction}s`])
        .sort(([, a], [, b]) => a - b)
        .map(([id]) => (node.portConfigurations[id] ??= { label: null, flags: [] }))

    if (configurations.some(({ templateIndex }) => templateIndex !== undefined)) {
        return
    }

    let index = 0

    for (const configuration of configurations) {
        // In a document from before this was recorded, only an added port has a description or a type.
        const isAdded = configuration.description !== undefined || configuration.typeName !== undefined
        configuration.templateIndex = isAdded ? null : index++
    }
}
