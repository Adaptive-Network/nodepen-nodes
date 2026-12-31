import React, { useCallback, useState } from 'react'
import type { ContextMenu } from '@core/types/overlay'
import type { GroupContextMenuContext } from '@core/types/overlay/ContextMenuContext'
import { MenuBody, MenuDivider } from '../../common'
import { PickColorButton } from '../color-swatch-context-menu/buttons'
import { SelectGroupButton, UngroupButton, AddToGroupButton, RemoveFromGroupButton } from './buttons'
import { useDispatch, useStore } from '$'
import { Dialog, ColorPicker } from '@/views/components'
import { saveDocument } from '@core/store/utils/saveDocument'
import { DEFAULT_THEME } from '@core/theme/theme'
import { hexToRgb, rgbToHex, type RGB } from '@core/utils/color'

type GroupContextMenuProps = {
    position: ContextMenu['position']
    context: GroupContextMenuContext
}

// Matches the group's own default (see `Ctrl+G` in useGlobalHotkeys).
const DEFAULT_COLOR: RGB = hexToRgb(DEFAULT_THEME.ink) ?? { r: 0, g: 0, b: 0 }

const GroupContextMenu = ({ position, context }: GroupContextMenuProps) => {
    const { groupId } = context

    const { apply, clearInterface } = useDispatch()

    const group = useStore((state) => state.document.groups[groupId])

    const [showColorPicker, setShowColorPicker] = useState(false)

    const handlePickColorClick = useCallback(() => {
        setShowColorPicker(true)
    }, [])

    const handleCloseDialog = useCallback(() => {
        setShowColorPicker(false)
        clearInterface()
    }, [clearInterface])

    const handleSubmitColor = useCallback((value: RGB) => {
        apply((state) => {
            const targetGroup = state.document.groups[groupId]

            if (!targetGroup) {
                console.log(`🐍 Could not find group ${groupId} to set color`)
                return
            }

            targetGroup.color = rgbToHex(value)

            // Cosmetic-only change, no need to expire the solution -- just save.
            saveDocument(state)
        })
        handleCloseDialog()
    }, [groupId, handleCloseDialog])

    if (!group) {
        return null
    }

    const currentColor = hexToRgb(group.color) ?? DEFAULT_COLOR

    return (
        <>
            {!showColorPicker ? (
                <MenuBody position={position}>
                    <SelectGroupButton groupId={groupId} />
                    <MenuDivider />
                    <UngroupButton groupId={groupId} />
                    <AddToGroupButton groupId={groupId} />
                    <RemoveFromGroupButton groupId={groupId} />
                    <MenuDivider />
                    <PickColorButton onClick={handlePickColorClick} />
                </MenuBody>
            ) : null}
            {showColorPicker ? (
                <Dialog onClose={handleCloseDialog}>
                    <ColorPicker value={currentColor} onSubmit={handleSubmitColor} onClose={handleCloseDialog} />
                </Dialog>
            ) : null}
        </>
    )
}

export default React.memo(GroupContextMenu)
