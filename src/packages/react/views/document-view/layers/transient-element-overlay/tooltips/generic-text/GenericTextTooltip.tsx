import React from 'react'
import type { TooltipConfiguration } from '@core/types/overlay'
import type { GenericTextTooltipContext } from '@core/types/overlay/TooltipContext'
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
