import type { NodesAppState } from '@core/store/state'

/** First session currently dragging a node via presence, if any. */
export const getPresenceDrag = (state: NodesAppState, nodeInstanceId: string) => {
    const drags = state.presence.drag[nodeInstanceId]

    if (!drags) {
        return null
    }

    // Has this sessions already handled this node's drag?
    const reconciled = state.registry.remoteDrags[nodeInstanceId]

    for (const sessionId of Object.keys(state.presence.sessions)) {
        const drag = drags[sessionId]

        const resolved = reconciled?.[sessionId]
        if (drag && resolved && resolved.x === drag.x && resolved.y === drag.y) {
            continue
        }

        if (drag) {
            return drag
        }
    }

    return null
}
