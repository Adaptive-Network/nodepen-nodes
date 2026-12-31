import type * as NodePen from '@core/types'
import ValueListPort from './ValueListPort'
import { getValueListPortTemplate } from '@core/utils/templates/getGenericParameterDefinition'

type ValueListPortsProps = {
    node: NodePen.DocumentNode
    template: NodePen.NodeTemplate
}

export const ValueListPorts = ({ node, template }: ValueListPortsProps) => {
    return (
        <>
            <ValueListPort nodeInstanceId={node.instanceId} portInstanceId='output' template={getValueListPortTemplate(template, 'output')} />
        </>
    )
}
