import type * as NodePen from '@core/types'
import MDSliderPort from './MDSliderPort'
import { getMDSliderPortTemplate } from '@core/utils/templates/getGenericParameterDefinition'

type MDSliderPortsProps = {
    node: NodePen.DocumentNode
    template: NodePen.NodeTemplate
}

export const MDSliderPorts = ({ node, template }: MDSliderPortsProps) => {
    return (
        <MDSliderPort nodeInstanceId={node.instanceId} portInstanceId="output" template={getMDSliderPortTemplate(template, 'output')} />
    )
}
