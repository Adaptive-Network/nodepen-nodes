import type * as NodePen from '@adaptive-network/nodepen-core/types'
import { COLORS } from '@adaptive-network/nodepen-core'
import { useSelectionColor } from '@/hooks/useSelectionColor'
import { useNodeInternalState } from '../../context/node-state'

type GraphMapperBodyProps = {
    node: NodePen.DocumentNode
}

export const GraphMapperBody = ({ node }: GraphMapperBodyProps) => {
    const { position } = useNodeInternalState()

    const { width, height } = node.dimensions

    const { sessionColor, presenceColor } = useSelectionColor(node.instanceId)

    return (
        <g id={`graph-mapper-body-${node.instanceId}`}>
            <rect
                x={position.x}
                y={position.y}
                width={width}
                height={height}
                rx={7}
                ry={7}
                fill={presenceColor ?? sessionColor}
                stroke={COLORS.DARK}
                strokeWidth={2}
                pointerEvents="auto"
            />
        </g>
    )
}
