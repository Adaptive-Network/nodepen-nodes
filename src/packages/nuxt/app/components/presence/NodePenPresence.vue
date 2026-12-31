<script setup lang="ts">
import { useNodesStore } from '../../composables/useNodesStore'

/** What other people are doing: `below` is drawn under the nodes, and `above` over them. */
defineProps<{ layer: 'below' | 'above' }>()

const sessions = useNodesStore(({ presence }) => presence.sessions)
const ownId = useNodesStore(({ presence }) => presence.sessionId)
const wires = useNodesStore(({ presence }) => presence.wires)
</script>

<template>
    <g pointer-events="none">
        <template v-for="(session, id) in sessions" :key="id">
            <g v-if="id !== ownId" :data-session-id="id" :style="{ '--np-presence-color': session.color }">
                <NodePenPresenceRegion :session-id="String(id)" :part="layer === 'below' ? 'fill' : 'border'" />
                <template v-if="layer === 'above'">
                    <NodePenPresenceWire
                        v-for="wire in wires[id]"
                        :key="`${wire.portAnchor.nodeInstanceId},${wire.portAnchor.portInstanceId}`"
                        :session-id="String(id)"
                        :wire
                    />
                    <NodePenPresenceCursor :id="String(id)" :session />
                </template>
            </g>
        </template>
    </g>
</template>
