import React, { useCallback } from 'react'
import { MenuItem } from '@ui-sdk/react/menu'
import { MenuBody, MenuButton } from '../../common'
import type { ContextMenu } from '@core/types/overlay'
import type { PortDisconnectContextMenuContext } from '@core/types/overlay/ContextMenuContext'
import { useDispatch } from '$'
import { PortTypeIcon } from '@/components/icons'
import { expireSolution } from '@core/store/utils'
import { usePortConnections, type PortConnection } from '@/hooks'

type PortDisconnectContextMenuProps = {
    position: ContextMenu['position']
    context: PortDisconnectContextMenuContext
}

export const PortDisconnectContextMenu = ({ position, context }: PortDisconnectContextMenuProps) => {
    const { nodeInstanceId, portInstanceId, direction } = context

    const { apply, clearInterface } = useDispatch()

    const connections = usePortConnections(nodeInstanceId, portInstanceId, direction)

    const handleDisconnect = useCallback(({ input, output }: PortConnection) => {
        apply((state) => {
            const node = state.document.nodes[input.nodeInstanceId]
            const sources = node?.sources[input.portInstanceId]

            if (!sources) {
                return
            }

            node.sources[input.portInstanceId] = sources.filter(
                (source) => !(source.nodeInstanceId === output.nodeInstanceId && source.portInstanceId === output.portInstanceId)
            )

            expireSolution(state)
        })

        clearInterface()
    }, [apply, clearInterface])

    if (connections.length === 0) {
        return (
            <MenuBody position={position}>
                <MenuItem className="np-menu-item" disabled>
                    <span className="np-menu-label">No connections</span>
                </MenuItem>
            </MenuBody>
        )
    }

    return (
        <MenuBody position={position}>
            {connections.map((connection) => {
                const { nodeInstanceId, portInstanceId } = direction === 'input' ? connection.output : connection.input
                return (
                    <MenuButton
                        key={`port-disconnect-${nodeInstanceId}-${portInstanceId}`}
                        icon={<PortTypeIcon typeName={connection.meta.typeName} />}
                        label={connection.meta.label}
                        action={() => handleDisconnect(connection)}
                    />
                )
            })}
        </MenuBody>
    )
}
