import React from 'react'
import { useStore } from '$'
import type { ContextMenu } from '@core/types/overlay'
import type { ClusterContextMenuContext } from '@core/types/overlay/ContextMenuContext'
import { MenuBody, MenuDivider } from '../../common'
import { EditClusterButton, ViewClusterButton } from './buttons'

type ClusterContextMenuProps = {
    position: ContextMenu['position']
    context: ClusterContextMenuContext
}

export const ClusterContextMenu = ({ position, context }: ClusterContextMenuProps) => {
    const { clusterInstanceId } = context

    const hasRef = useStore((state) => state.document.clusters[clusterInstanceId]?.ref !== null)

    return (
        <MenuBody position={position}>
            <EditClusterButton clusterInstanceId={clusterInstanceId} />
            {hasRef && (
                <>
                    <MenuDivider />
                    <ViewClusterButton clusterInstanceId={clusterInstanceId} />
                </>
            )}
        </MenuBody>
    )
}
