import { getWireEditModalityFromEvent, rafBatcher, store } from '@adaptive-network/nodepen-core'
import type { NodePortReference } from '@adaptive-network/nodepen-core'

type Port = NodePortReference & { direction: 'input' | 'output' }

/** Listeners that start a wire from a port, or offer the port as the end of one. */
export function useNodePort(port: () => Port) {
    const { apply } = store.getState().dispatch

    const canEdit = (e: PointerEvent): boolean => e.pointerType === 'mouse' && !!store.getState().app.flags.isEditable

    const getCursor = ({ pointerId, pageX, pageY }: PointerEvent) => ({ pointerId, position: { x: pageX, y: pageY } })

    const onPointerdown = (e: PointerEvent): void => {
        if (e.pointerType !== 'mouse' || e.button !== 0) {
            return
        }

        // Otherwise the node would start a drag.
        e.stopPropagation()

        if (!canEdit(e)) {
            return
        }

        const { direction, ...portAnchor } = port()

        apply((state) => {
            state.registry.wires.live = {
                cursor: getCursor(e),
                connections: { [portAnchor.portInstanceId]: { portAnchor, portAnchorType: direction } },
                target: null,
                mode: getWireEditModalityFromEvent(e),
            }
        })
    }

    const onPointerenter = (e: PointerEvent): void => {
        if (!canEdit(e)) {
            return
        }

        const { direction, ...target } = port()

        apply(({ registry: { wires } }) => {
            wires.live.mode = getWireEditModalityFromEvent(e)

            // A wire joins an input and an output of two different nodes.
            const isAllowed = Object.values(wires.live.connections).every(
                ({ portAnchor, portAnchorType }) =>
                    portAnchorType !== direction && portAnchor.nodeInstanceId !== target.nodeInstanceId
            )

            if (isAllowed) {
                wires.live.target = target
            }
        })
    }

    const onPointermove = (e: PointerEvent): void => {
        if (canEdit(e)) {
            rafBatcher.schedule('wire-cursor-move', (state) => {
                state.registry.wires.live.cursor = getCursor(e)
            })
        }
    }

    const onPointerleave = (): void => {
        rafBatcher.cancel('wire-cursor-move')

        apply(({ registry: { wires } }) => {
            wires.live.target = null

            if (Object.keys(wires.live.connections).length === 0) {
                wires.live.cursor = null
            }
        })
    }

    return {
        pointerdown: onPointerdown,
        pointerenter: onPointerenter,
        pointermove: onPointermove,
        pointerleave: onPointerleave,
    }
}
