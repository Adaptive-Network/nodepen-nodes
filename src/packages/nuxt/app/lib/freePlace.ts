import { store } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { getEditor, toScreen } from './canvas'
import type { Point } from './canvas'
import { findFreePlace } from './gestures'

/**
 * Where a new node can go without covering another one, as its top left corner: at `wanted`, or else as near to it as
 * possible. Without that, near the middle of what you see of the canvas.
 */
export const getFreePlace = ({ width, height }: DocumentNode['dimensions'], wanted?: Point): Point => {
    const { camera, document, ui: { sidebar: { inset } } } = store.getState()
    const { viewport, zoom, position } = camera

    // Below the text of an instruction.
    const TOP = 110
    const MARGIN = 20
    const origin = toScreen({ x: 0, y: 0 }, camera)
    const area = {
        x: (inset + MARGIN - origin.x) / zoom,
        y: (TOP - origin.y) / zoom,
        width: (viewport.width - inset - MARGIN * 2) / zoom,
        height: (viewport.height - TOP - MARGIN) / zoom,
    }

    const taken = Object.values(document.nodes).map(({ position, dimensions }) => ({ ...position, ...dimensions }))
    const editor = getEditor()?.getBoundingClientRect()
    const model = getEditor()?.querySelector('.np-model')?.getBoundingClientRect()

    if (editor && model?.width) {
        taken.push({
            x: (model.x - editor.x - origin.x) / zoom,
            y: (model.y - editor.y - origin.y) / zoom,
            width: model.width / zoom,
            height: model.height / zoom,
        })
    }

    const middle = { x: position.x + inset / 2 / zoom - width / 2, y: -position.y - height / 2 }

    return findFreePlace({ width, height }, wanted ?? middle, area, taken)
}
