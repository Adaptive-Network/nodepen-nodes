import { store } from '@adaptive-network/nodepen-core'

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
