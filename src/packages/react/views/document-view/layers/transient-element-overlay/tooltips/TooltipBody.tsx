import React from 'react'
import { Tooltip, TooltipContent } from '@ui-sdk/react/tooltip'
import { useAnchor } from '../common/useAnchor'

type TooltipBodyProps = {
    children: React.ReactNode
    position: {
        x: number
        y: number
    }
    className?: string
    align?: 'start' | 'center'
    sideOffset?: number
}

/** The store decides which tooltips there are, so this one is always open. */
export const TooltipBody = ({ children, position, className = 'np-tooltip', align = 'start', sideOffset = 0 }: TooltipBodyProps) => {
    const { anchor, container } = useAnchor(position)

    return (
        <Tooltip open>
            <TooltipContent className={className} anchor={anchor} container={container} side="bottom" align={align} sideOffset={sideOffset}>
                {children}
            </TooltipContent>
        </Tooltip>
    )
}
