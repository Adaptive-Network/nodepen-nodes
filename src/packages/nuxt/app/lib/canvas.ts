import { store } from '@adaptive-network/nodepen-core'
import type { NodesAppState } from '@adaptive-network/nodepen-core'

export type Point = { x: number; y: number }

type ClientPoint = { clientX: number; clientY: number }

/** Position on screen, measured from the centre of the editor. */
export const fromCentre = ({ clientX, clientY }: ClientPoint): Point => {
    const { left, top, width, height } = store.getState().registry.canvasRoot.current!.getBoundingClientRect()

    return { x: clientX - left - width / 2, y: clientY - top - height / 2 }
}

/** Turns a position from `fromCentre` into one in the document. The camera's y axis points up. */
export const toWorld = ({ x, y }: Point): Point => {
    const { position, zoom } = store.getState().camera

    return { x: position.x + x / zoom, y: y / zoom - position.y }
}

/** A rectangle, from its top left corner. */
export type Box = Point & { width: number; height: number }

type Camera = NodesAppState['camera']

/** Turns a position in the document into pixels from the top left corner of the editor. */
export const toScreen = ({ x, y }: Point, { position, viewport, zoom }: Camera): Point => ({
    x: (x - position.x) * zoom + viewport.width / 2,
    y: (y + position.y) * zoom + viewport.height / 2,
})

/** What a node, or one of its ports, is drawn with. */
export const getCanvasElement = (nodeId: string, portId?: string): SVGGElement | null => {
    const node = `[data-node-id="${CSS.escape(nodeId)}"]`
    const port = portId === undefined ? '' : ` [data-port-id="${CSS.escape(portId)}"]`

    return store.getState().registry.canvasRoot.current?.querySelector<SVGGElement>(node + port) ?? null
}

/** The element around the canvas, the overlay and the panels. */
export const getEditor = (): HTMLElement | null => store.getState().registry.canvasRoot.current?.parentElement ?? null
