import type * as NodePen from '@adaptive-network/nodepen-core/types'
import MDSliderPort from './MDSliderPort'
import { getMDSliderPortTemplate } from '@adaptive-network/nodepen-core'

type MDSliderPortsProps = {
    node: NodePen.DocumentNode
    template: NodePen.NodeTemplate
}

export const MDSliderPorts = ({ node, template }: MDSliderPortsProps) => {
    return (
        <MDSliderPort nodeInstanceId={node.instanceId} portInstanceId="output" template={getMDSliderPortTemplate(template, 'output')} />
    )
}
