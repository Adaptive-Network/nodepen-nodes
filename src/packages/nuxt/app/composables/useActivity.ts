import { onMounted, onScopeDispose } from 'vue'
import type { Ref } from 'vue'
import { deepEqual, store } from '@adaptive-network/nodepen-core'
import type { DocumentPresence, NodesAppStore } from '@adaptive-network/nodepen-core'
import { fromCentre, toWorld } from '../lib/canvas'

/** What the user is doing now, in the form that `presence` takes for each session. */
export type NodePenActivity = {
    cursor: DocumentPresence['cursors'][string]
    camera: DocumentPresence['cameras'][string]
    selection: DocumentPresence['selection'][string]
    selectionRegion: DocumentPresence['selectionRegions'][string]
    wires: DocumentPresence['wires'][string]
    /** Per node. After the drag, `isFinal` is true, until the next one starts. */
    drag: Record<string, DocumentPresence['drag'][string][string]>
}

const getPositions = ({ document }: NodesAppStore, ids: string[], dx: number, dy: number, isFinal: boolean) =>
    Object.fromEntries(
        ids.flatMap((id) => {
            const position = document.nodes[id]?.position

            return position ? [[id, { x: position.x + dx, y: position.y + dy, isFinal }]] : []
        })
    )

// @lat: [[nuxt-layer#Presence]]
/** Reports what the user does, at most once per frame, for the app to send to other people. */
export function useActivity(canvas: Readonly<Ref<HTMLElement | null>>, report: (activity: NodePenActivity) => void) {
    let pointer: { clientX: number; clientY: number } | null = null
    let drag: NodePenActivity['drag'] = {}
    let isDragging = false
    let reported: NodePenActivity | null = null
    let frame: number | null = null

    const updateDrag = (state: NodesAppStore): void => {
        const { isActive, isCopyActive, dx, dy, includedNodeIds } = state.registry.drag

        if (isActive && !isCopyActive && (dx !== 0 || dy !== 0)) {
            drag = getPositions(state, Object.keys(includedNodeIds), dx, dy, false)
            isDragging = true
        } else if (isDragging && !isActive) {
            drag = getPositions(state, Object.keys(drag), 0, 0, true)
            isDragging = false
        }
    }

    const send = (): void => {
        frame = null

        const { camera, registry: { selection, wires } } = store.getState()
        const { region } = selection

        const activity: NodePenActivity = {
            // Worked out here, because the canvas can also move under a pointer that stands still.
            cursor: pointer && canvas.value ? toWorld(fromCentre(pointer)) : null,
            camera: { ...camera.position, zoom: camera.zoom },
            selection: [...selection.nodes],
            selectionRegion: region.isActive ? { from: { ...region.from }, to: { ...region.to } } : null,
            wires: Object.values(wires.live.connections).map(({ portAnchor }) => ({
                portAnchor: { ...portAnchor },
                targetAnchor: wires.live.target && {
                    nodeInstanceId: wires.live.target.nodeInstanceId,
                    portInstanceId: wires.live.target.portInstanceId,
                },
            })),
            drag,
        }

        if (!deepEqual(activity, reported)) {
            reported = activity
            report(activity)
        }
    }

    const schedule = (): void => {
        frame ??= requestAnimationFrame(send)
    }

    const unsubscribe = store.subscribe((state) => {
        updateDrag(state)
        schedule()
    })

    const abort = new AbortController()

    onMounted(() => {
        const { signal } = abort

        canvas.value?.addEventListener('pointermove', ({ clientX, clientY }) => {
            pointer = { clientX, clientY }
            schedule()
        }, { signal })
        canvas.value?.addEventListener('pointerleave', () => {
            pointer = null
            schedule()
        }, { signal })
    })

    onScopeDispose(() => {
        unsubscribe()
        abort.abort()

        if (frame !== null) {
            cancelAnimationFrame(frame)
        }
    })
}
