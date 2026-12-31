import type * as NodePen from '@adaptive-network/nodepen-core/types'
import { shallow } from 'zustand/shallow'
import { useStore } from '$'
import { getNodePortTemplate, getPortTemplateFromConfiguration } from '@adaptive-network/nodepen-core'

export const useNodePortTemplate = (nodeInstanceId: string, portInstanceId: string): NodePen.PortTemplate | null => {
    const template = useStore((state) => {
        const node = state.document.nodes[nodeInstanceId]

        if (!node) {
            return null
        }

        const nodeTemplate = state.templates[node.templateId]

        if (!nodeTemplate) {
            const direction = Object.keys(node.inputs).includes(portInstanceId)
                ? 'input'
                : Object.keys(node.outputs).includes(portInstanceId)
                    ? 'output'
                    : null

            return direction ? getPortTemplateFromConfiguration(node, portInstanceId, direction) : null
        }

        const direction = Object.keys(node.inputs).includes(portInstanceId)
            ? 'input'
            : Object.keys(node.outputs).includes(portInstanceId)
                ? 'output'
                : null

        if (!direction) {
            return null
        }

        return getNodePortTemplate(node, nodeTemplate, portInstanceId, direction)
    }, shallow)

    return template
}
