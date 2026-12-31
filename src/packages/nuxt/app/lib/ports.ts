import { getFallbackPortTemplate, getNodePortTemplate } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate, PortTemplate } from '@adaptive-network/nodepen-core'

export type PortDirection = 'input' | 'output'

export type NodePort = { id: string; direction: PortDirection; template: PortTemplate }

/** A node's ports, each with the template that describes it. */
export const getPorts = (
    node: DocumentNode,
    template: NodeTemplate,
    directions: PortDirection[] = ['input', 'output']
): NodePort[] =>
    directions.flatMap((direction) =>
        Object.entries(node[`${direction}s`]).map(([id, order]) => ({
            id,
            direction,
            template: getNodePortTemplate(node, template, id, direction) ?? getFallbackPortTemplate(template, direction, order),
        }))
    )
