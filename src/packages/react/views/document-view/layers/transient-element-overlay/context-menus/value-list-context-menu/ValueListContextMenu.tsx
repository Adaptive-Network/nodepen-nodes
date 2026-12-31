import React, { useCallback, useState } from 'react'
import type * as NodePen from '@adaptive-network/nodepen-core/types'
import type { ContextMenu, ValueListContextMenuContext } from '@adaptive-network/nodepen-core'
import { MenuBody, MenuHeader } from '../../common'
import { EditOptionsButton } from './buttons'
import { useDispatch, useStore } from '$'
import { getIconAsImage, getValueListConfig } from '@adaptive-network/nodepen-core'
import { Dialog } from '@/views/components'
import { ValueListOptionsForm } from '@/components/nodes/value-list/forms/ValueListOptionsForm'
import { PinButton } from '../port-context-menu/buttons'

type ValueListContextMenuProps = {
    position: ContextMenu['position']
    context: ValueListContextMenuContext
}

const ValueListContextMenu = ({ position, context }: ValueListContextMenuProps) => {
    const { nodeInstanceId } = context

    const { clearInterface } = useDispatch()

    const node = useStore((state) => state.document.nodes[nodeInstanceId])

    const [showEditDialog, setShowEditDialog] = useState(false)

    const handleEditOptionsClick = useCallback(() => {
        setShowEditDialog(true)
    }, [])

    const handleCloseDialog = useCallback(() => {
        setShowEditDialog(false)
        clearInterface()
    }, [clearInterface])

    if (!node) {
        return null
    }

    return (
        <>
            {!showEditDialog ? (
                <MenuBody position={position}>
                    <PinButton nodeInstanceId={nodeInstanceId} portInstanceId="input" controlType="input" />
                    <EditOptionsButton onClick={handleEditOptionsClick} />
                </MenuBody>
            ) : null}
            {showEditDialog ? (
                <Dialog onClose={handleCloseDialog}>
                    <ValueListOptionsForm node={node} config={getValueListConfig(node)} onClose={handleCloseDialog} />
                </Dialog>
            ) : null}
        </>
    )
}

export default React.memo(ValueListContextMenu)
