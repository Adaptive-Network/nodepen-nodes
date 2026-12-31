import React from 'react'
import type { TooltipConfiguration, GenericTextTooltipContext } from '@adaptive-network/nodepen-core'
import { useTooltip } from '../hooks'
import { TooltipBody } from '../TooltipBody'

type Props = {
    tooltipKey: string
    config: TooltipConfiguration
    context: GenericTextTooltipContext
}

const HEIGHT = 24

export const GenericTextTooltip = ({ tooltipKey, config, context }: Props) => {
    const { position, anchor } = config

    useTooltip(tooltipKey, config)

    return (
        <TooltipBody position={position} className="np-tooltip np-tooltip-label" align={anchor === 'left' ? 'start' : 'center'} sideOffset={-HEIGHT / 2}>
            {context.textContent}
        </TooltipBody>
    )
}
