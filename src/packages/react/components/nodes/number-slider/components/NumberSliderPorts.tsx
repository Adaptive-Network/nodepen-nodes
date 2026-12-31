import type * as NodePen from '@core/types'
import { useStore } from '$'
import NumberSliderPort from './NumberSliderPort'
import { getNumberSliderPortTemplate } from '@core/utils/templates/getGenericParameterDefinition'

type NumberSliderPortsProps = {
    node: NodePen.DocumentNode
}

export const NumberSliderPorts = ({ node }: NumberSliderPortsProps) => {
    const template = useStore.getState().templates[node.templateId]

    return (
        <>
            <NumberSliderPort nodeInstanceId={node.instanceId} portInstanceId='output' template={getNumberSliderPortTemplate(template)} />
        </>
    )
}