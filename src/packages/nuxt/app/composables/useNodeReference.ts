import { useNodesStore } from './useNodesStore'
import { useRemoteDrags } from './useRemoteDrags'
import { getCanvasElement, toScreen } from '../lib/canvas'
import type { Box } from '../lib/canvas'
import { getNodeDrawnPosition } from '../lib/nodePosition'

/** A node, or one of its ports. */
export type NodeTarget = { nodeId: string; portId?: string }

export type NodeReference = NodeTarget & {
    /** Where it is in the document. A port is a point, so its width and height are 0. */
    world: Box
    /** Where it is drawn now, in pixels from the top left corner of the editor. */
    screen: Box
    /** What it is drawn with, or null when it isn't drawn yet. Ask for it when you need it: it can be replaced. */
    getElement: () => SVGGElement | null
}

const isEqual = (a: Box | undefined, b: Box | undefined): boolean =>
    a?.x === b?.x && a?.y === b?.y && a?.width === b?.width && a?.height === b?.height

// @lat: [[nuxt-layer#Overlay#References to nodes]]
/**
 * Follows a node or a port: its element and where it is, also while someone drags it or the canvas moves.
 * It is null while there is no such node or port.
 */
export function useNodeReference(target: () => NodeTarget | null | undefined) {
    const remoteDrags = useRemoteDrags()

    return useNodesStore<NodeReference | null>(
        (state) => {
            const { nodeId, portId } = target() ?? {}
            const node = nodeId === undefined ? undefined : state.document.nodes[nodeId]
            const position = node && getNodeDrawnPosition(state, node.instanceId, remoteDrags)
            const anchor = portId === undefined ? undefined : node?.anchors[portId]

            if (!node || !position || (portId !== undefined && !anchor)) {
                return null
            }

            const world = anchor
                ? { x: position.x + anchor.dx, y: position.y + anchor.dy, width: 0, height: 0 }
                : { ...position, ...node.dimensions }

            const { zoom } = state.camera

            return {
                nodeId: node.instanceId,
                portId,
                world,
                screen: { ...toScreen(world, state.camera), width: world.width * zoom, height: world.height * zoom },
                getElement: () => getCanvasElement(node.instanceId, portId),
            }
        },
        (a, b) => a?.nodeId === b?.nodeId
            && a?.portId === b?.portId
            && isEqual(a?.world, b?.world)
            && isEqual(a?.screen, b?.screen)
    )
}
