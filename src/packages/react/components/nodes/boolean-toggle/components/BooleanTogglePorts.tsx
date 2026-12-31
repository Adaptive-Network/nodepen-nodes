import type * as NodePen from '@adaptive-network/nodepen-core/types'
import BooleanTogglePort from './BooleanTogglePort'
import { getBooleanTogglePortTemplate } from '@adaptive-network/nodepen-core'

type BooleanTogglePortsProps = {
    node: NodePen.DocumentNode
    template: NodePen.NodeTemplate
}

export const BooleanTogglePorts = ({ node, template }: BooleanTogglePortsProps) => {
    return (
        <>
            <BooleanTogglePort nodeInstanceId={node.instanceId} portInstanceId='output' template={getBooleanTogglePortTemplate(template, 'output')} />
        </>
    )
}
