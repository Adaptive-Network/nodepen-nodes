import type * as NodePen from '@adaptive-network/nodepen-core/types'
import ValueListPort from './ValueListPort'
import { getValueListPortTemplate } from '@adaptive-network/nodepen-core'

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
