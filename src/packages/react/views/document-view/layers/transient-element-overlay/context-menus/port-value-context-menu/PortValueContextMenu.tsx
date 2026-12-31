import { MenuInput, MenuPopover } from "../../common"
import type { ContextMenu } from "@core/types/overlay"
import type { PortValueContextMenuContext } from "@core/types/overlay/ContextMenuContext"
import { useDispatch, useStore } from '$'
import { tryGetSingleValue } from "@core/utils/data-trees"
import { getDataTreeValueString } from "@core/utils/data-trees/getDataTreeValueString"
import { useCallback } from "react"
import { createSingleValue } from "@core/utils/data-trees/createSingleValue"
import type * as NodePen from '@core/types'
import { expireSolution } from "@core/store/utils"

type PortValueContextMenuProps = {
    position: ContextMenu['position']
    context: PortValueContextMenuContext
}

export const PortValueContextMenu = ({ position, context }: PortValueContextMenuProps) => {
    const { nodeInstanceId, portInstanceId, valueType } = context

    const { apply, clearInterface } = useDispatch()

    const node = useStore.getState().document.nodes[nodeInstanceId]

    const handleSubmit = useCallback((val: string) => {
        apply((state) => {
            const node = state.document.nodes[nodeInstanceId]

            if (!node) {
                return
            }

            node.values[portInstanceId] = createSingleValue(val, valueType as NodePen.DataTreeValueType)
            expireSolution(state)
        })
        clearInterface()
    }, [])

    if (!node) {
        return null
    }

    const initialDataTree = node.values[portInstanceId]
    const initialSingleValue = tryGetSingleValue(initialDataTree)
    const initialValue = getDataTreeValueString(initialSingleValue)

    return (
        <MenuPopover position={position} label={`Set ${valueType} value`}>
            <MenuInput valueType={valueType} initialValue={initialValue} onSubmit={handleSubmit} />
        </MenuPopover>
    )
}