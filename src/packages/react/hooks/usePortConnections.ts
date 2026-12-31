import { useMemo } from 'react'
import { useStoreRef } from '$'
import { getPortConnections } from '@adaptive-network/nodepen-core'
import type { PortConnection } from '@adaptive-network/nodepen-core'

export type { PortConnection }

/** Get every connection to the given port, as they were when the caller mounted. */
export const usePortConnections = (
    nodeInstanceId: string,
    portInstanceId: string,
    direction: 'input' | 'output'
): PortConnection[] => {
    const document = useStoreRef((state) => state.document)
    const templates = useStoreRef((state) => state.templates)

    return useMemo(
        () => getPortConnections(document.current, templates.current, nodeInstanceId, portInstanceId, direction),
        [nodeInstanceId, portInstanceId, direction]
    )
}
