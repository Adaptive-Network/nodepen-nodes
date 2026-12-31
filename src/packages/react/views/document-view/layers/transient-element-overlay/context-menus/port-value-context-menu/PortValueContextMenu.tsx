import { MenuInput, MenuPopover } from "../../common"
import type { ContextMenu, PortValueContextMenuContext } from '@adaptive-network/nodepen-core'
import { useDispatch, useStore } from '$'
import { tryGetSingleValue, getDataTreeValueString, createSingleValue, expireSolution } from '@adaptive-network/nodepen-core'
import { useCallback } from "react"
import type * as NodePen from '@adaptive-network/nodepen-core/types'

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