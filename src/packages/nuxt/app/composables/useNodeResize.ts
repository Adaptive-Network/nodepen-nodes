import { clamp, saveDocument, store } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { usePointerDrag } from './usePointerDrag'

type Side = -1 | 0 | 1

type Limits = { minWidth?: number; maxWidth?: number; minHeight?: number; maxHeight?: number }

/**
 * Listeners for an edge or corner that resizes a node. `[1, 0]` is the right edge and `[-1, -1]` the
 * top left corner. The opposite side stays in place.
 */
export function useNodeResize(
    node: () => DocumentNode,
    [sideX, sideY]: readonly [x: Side, y: Side],
    { minWidth = 60, maxWidth = 500, minHeight = 40, maxHeight = 500 }: Limits = {}
) {
    const { apply, clearSelection } = store.getState().dispatch

    let before: Pick<DocumentNode, 'position' | 'dimensions' | 'anchors'>

    const update = (next: typeof before): void => {
        const { instanceId } = node()

        apply((state) => {
            const current = state.document.nodes[instanceId]

            if (current) {
                Object.assign(current, next)
            }
        })
    }

    return usePointerDrag({
        start: () => {
            const { position, dimensions, anchors } = node()

            before = { position, dimensions, anchors }
            clearSelection()
        },
        move: (dx, dy) => {
            const { position, dimensions, anchors } = before

            const width = sideX ? clamp(dimensions.width + dx * sideX, minWidth, maxWidth) : dimensions.width
            const height = sideY ? clamp(dimensions.height + dy * sideY, minHeight, maxHeight) : dimensions.height

            update({
                position: {
                    x: sideX < 0 ? position.x + dimensions.width - width : position.x,
                    y: sideY < 0 ? position.y + dimensions.height - height : position.y,
                },
                dimensions: { width, height },
                // Ports sit in the middle of the left and right side.
                anchors: {
                    ...anchors,
                    ...(anchors.input && { input: { dx: 0, dy: height / 2 } }),
                    ...(anchors.output && { output: { dx: width, dy: height / 2 } }),
                },
            })
        },
        end: () => apply(saveDocument),
        cancel: () => update(before),
    })
}
