import React, { useCallback } from 'react'
import type * as NodePen from '@adaptive-network/nodepen-core/types'
import { MenuButton } from '../../../common'
import { STYLES } from '@adaptive-network/nodepen-core'

type PickGeometryButtonProps = {
    portTemplate: NodePen.PortTemplate
    onClick: () => void
}

export const PickGeometryButton = ({ portTemplate, onClick }: PickGeometryButtonProps) => {
    const { typeName } = portTemplate

    const handleClick = useCallback(() => {
        onClick()
    }, [])

    const icon = (
        <svg {...STYLES.BUTTON.SMALL}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
        </svg>
    )

    const label = typeName === 'geometry' ? 'Pick geometry' : `Pick ${typeName} geometry`

    return <MenuButton icon={icon} label={label} action={handleClick} />
}
