import React, { useCallback } from 'react'
import { MenuButton } from '../../../common'
import { STYLES } from '@adaptive-network/nodepen-core'

type DisconnectButtonProps = {
    onClick: (pageY: number) => void
}

export const DisconnectButton = ({ onClick }: DisconnectButtonProps) => {
    const handleClick = useCallback((element: HTMLElement) => {
        const { top } = element.getBoundingClientRect()
        onClick(top)
    }, [onClick])

    const icon = (
        <svg {...STYLES.BUTTON.SMALL}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
    )

    return <MenuButton icon={icon} label="Disconnect" action={handleClick} />
}
