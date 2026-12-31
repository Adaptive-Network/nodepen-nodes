<script setup lang="ts">
import { computed } from 'vue'
import { getWireEditModalityFromEvent, getWirePath, rafBatcher, store } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { fromCentre, toWorld } from '../../lib/canvas'
import type { Point } from '../../lib/canvas'
import { getWireArrow } from '../../lib/shapes'
import { useDocumentEvent } from '../../lib/useDocumentEvent'

/** The wire that follows the pointer while you connect two ports. */

const { apply, commitLiveWireEdit } = store.getState().dispatch

const live = useNodesStore((state) => state.registry.wires.live)
const nodes = useNodesStore((state) => state.document.nodes)
const camera = useNodesStore((state) => state.camera)

const isDrawing = (): boolean => Object.keys(live.value.connections).length > 0

useDocumentEvent('pointermove', ({ pointerId, pageX, pageY }) => {
    if (isDrawing()) {
        rafBatcher.schedule('wire-cursor-move', (state) => {
            state.registry.wires.live.cursor = { pointerId, position: { x: pageX, y: pageY } }
        })
    }
})

const finish = (): void => {
    if (isDrawing()) {
        rafBatcher.cancel('wire-cursor-move')
        commitLiveWireEdit()
    }
}

useDocumentEvent('pointerup', finish)
useDocumentEvent('pointercancel', () => {
    if (isDrawing()) {
        // Without a target, finishing changes nothing.
        apply((state) => {
            state.registry.wires.live.target = null
        })
        finish()
    }
})

// Shift adds a wire, Ctrl removes one, and neither replaces.
const updateMode = (e: KeyboardEvent): void => {
    if (live.value.cursor) {
        apply((state) => {
            state.registry.wires.live.mode = getWireEditModalityFromEvent(e)
        })
    }
}

useDocumentEvent('keydown', updateMode)
useDocumentEvent('keyup', updateMode)

const getAnchor = (nodeId: string, portId: string): Point | null => {
    const node = nodes.value[nodeId]
    const anchor = node?.anchors[portId]

    return node && anchor ? { x: node.position.x + anchor.dx, y: node.position.y + anchor.dy } : null
}

const cursor = computed(() => {
    // Read here, so that the wire also follows when the camera moves underneath the pointer.
    const { zoom } = camera.value
    const position = live.value.cursor?.position

    if (!position) {
        return null
    }

    return { ...toWorld(fromCentre({ clientX: position.x - scrollX, clientY: position.y - scrollY })), zoom }
})

const wires = computed(() => {
    const { connections, target } = live.value
    const end = target && getAnchor(target.nodeInstanceId, target.portInstanceId)

    return Object.entries(connections).flatMap(([key, { portAnchor, portAnchorType }]) => {
        const from = getAnchor(portAnchor.nodeInstanceId, portAnchor.portInstanceId)
        const to = end ?? cursor.value

        if (!from || !to) {
            return []
        }

        const isOutput = portAnchorType === 'output'

        return [{
            key,
            path: isOutput ? getWirePath(from, to) : getWirePath(to, from),
            arrow: end ? null : getWireArrow(to, isOutput),
        }]
    })
})

const ui = useNodePenUi('wire')
</script>

<template>
    <g pointer-events="none">
        <g v-for="{ key, path, arrow } in wires" :key="key" data-live>
            <path :class="ui('line')" :d="path" />
            <path v-if="arrow" :class="ui('arrow')" :d="arrow" />
        </g>
        <!-- Shows what releasing the wire does. It stays the same size at every zoom. -->
        <g
            v-if="cursor && live.mode"
            :class="ui('cursor')"
            :data-mode="live.mode"
            :transform="`translate(${cursor.x} ${cursor.y}) scale(${1 / cursor.zoom}) translate(3 -35)`"
        >
            <path
                :class="ui('cursor-arrow')"
                d="M24.57 18.12l4.04 4.04a1 1 0 0 1 0 1.41l-4.04 4.04a1 1 0 0 1-1.71-.71v-8.07a1 1 0 0 1 1.71-.71Z"
            />
            <path d="M22 23H10a2 2 0 0 1-2-2v-3" />
            <path v-if="live.mode !== 'set'" d="M22 10h-8" />
            <path v-if="live.mode === 'merge'" d="M18 14V6" />
        </g>
    </g>
</template>
