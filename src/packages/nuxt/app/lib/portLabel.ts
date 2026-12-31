import { getNodeTypeForTemplate, getPortTemplate } from '@adaptive-network/nodepen-core'
import type { NodesAppState } from '@adaptive-network/nodepen-core'

/** The name and description of a port: the ones the user gave it, or else the ones of its template. */
export const getPortText = (
    { document, templates, ui }: NodesAppState,
    nodeInstanceId: string,
    portInstanceId: string,
    direction: 'input' | 'output'
): { label: string; description: string; typeName: string } | null => {
    const node = document.nodes[nodeInstanceId]

    if (!node) {
        return null
    }

    const { name, nickName, description, typeName } = getPortTemplate(document, Object.values(templates), {
        nodeInstanceId,
        portInstanceId,
        direction,
    })
    const template = templates[node.templateId]
    const own = node.portConfigurations[portInstanceId]
    const isParameter = !!template && getNodeTypeForTemplate(template) === 'generic-parameter'

    return {
        label: own?.label ?? (isParameter ? template.name : ui.preferences.parameterLabels === 'fullname' ? name : nickName),
        description: own?.description ?? description,
        typeName,
    }
}
