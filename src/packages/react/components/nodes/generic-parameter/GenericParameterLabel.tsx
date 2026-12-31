import type * as NodePen from '@adaptive-network/nodepen-core/types'
import { COLORS, DIMENSIONS } from '@adaptive-network/nodepen-core'
import { useFitText } from '@/hooks'
import { usePortLabel } from '@/hooks/usePortLabel'
import { useNodeInternalState } from '../context/node-state'

const { NODE_INTERNAL_PADDING, NODE_LABEL_FONT_SIZE, NODE_LABEL_WIDTH, NODE_PORT_MINIMUM_WIDTH } = DIMENSIONS

type GenericParameterLabelProps = {
    node: NodePen.DocumentNode
    template: NodePen.NodeTemplate
}

export const GenericParameterLabel = ({ node, template }: GenericParameterLabelProps) => {
    const { position } = useNodeInternalState()

    const { instanceId: id, dimensions } = node

    const { currentLabel } = usePortLabel(node.instanceId, 'input')

    const labelWidth = dimensions.width - 50
    const labelRef = useFitText(currentLabel, labelWidth)

    const labelY = position.y + dimensions.height - NODE_INTERNAL_PADDING * 2
    const labelX = position.x + 11 + 18 + 9

    return (
        <>
            <path id={`param-label-path-${id}`} d={`M ${labelX},${labelY} L ${labelX + labelWidth},${labelY}`} />
            <text ref={labelRef} className="np-font-panel np-font-panel-weight np-select-none np-pointer-events-none" fill={COLORS.DARK} fontSize={NODE_LABEL_FONT_SIZE}>
                <textPath href={`#param-label-path-${id}`} textAnchor="start">
                    {currentLabel}
                </textPath>
            </text>
        </>
    )
}