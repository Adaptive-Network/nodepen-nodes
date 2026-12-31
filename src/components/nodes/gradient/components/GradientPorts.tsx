import type * as NodePen from '@/types'
import { getNodePortTemplate } from '@/utils/ports/getNodePortTemplate'
import { getFallbackPortTemplate } from '@/utils/templates/getGenericParameterDefinition'
import GenericNodePort from '../../generic-node/components/GenericNodePort'
import GradientOutputPort from './GradientOutputPort'

type GradientPortsProps = {
    node: NodePen.DocumentNode
    template: NodePen.NodeTemplate
}

export const GradientPorts = ({ node, template }: GradientPortsProps) => {
    return (
        <>
            {Object.entries(node.inputs).map(([portInstanceId, order]) => (
                <GenericNodePort
                    key={`gradient-input-${portInstanceId}`}
                    nodeInstanceId={node.instanceId}
                    portInstanceId={portInstanceId}
                    template={getNodePortTemplate(node, template, portInstanceId, 'input') ?? getFallbackPortTemplate(template, 'input', order)}
                    nodeType="color-gradient"
                />
            ))}
            {Object.entries(node.outputs).map(([portInstanceId, order]) => (
                <GradientOutputPort
                    key={`gradient-output-${portInstanceId}`}
                    nodeInstanceId={node.instanceId}
                    portInstanceId={portInstanceId}
                    template={getNodePortTemplate(node, template, portInstanceId, 'output') ?? getFallbackPortTemplate(template, 'output', order)}
                />
            ))}
        </>
    )
}
