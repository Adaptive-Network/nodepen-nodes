<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodesStore } from '../../../composables/useNodesStore'
import { getPorts } from '../../../lib/ports'

/** All labelled ports of a node, with the buttons that add and remove them. */
const props = withDefaults(
    defineProps<{ node: DocumentNode; template: NodeTemplate; plain?: boolean; contentWidth?: number }>(),
    { contentWidth: DIMENSIONS.NODE_LABEL_WIDTH }
)

const ports = computed(() => {
    const all = getPorts(props.node, props.template)

    return all.map((port, i) => ({ ...port, isLast: all[i + 1]?.direction !== port.direction }))
})

/** The buttons are tiny, so they only show when you are zoomed in. */
const MIN_ZOOM = 2.5

const showChips = useNodesStore(
    ({ app, camera, solution }) => camera.zoom >= MIN_ZOOM && !!app.flags.isEditable && !solution.flags.isExpired
)
</script>

<template>
    <template v-for="{ id, direction, template: port, isLast } in ports" :key="id">
        <NodePenPort :node :port-id="id" :direction :template="port" :plain />
        <template v-if="showChips">
            <NodePenPortChip :node :port-id="id" :direction operation="add" :content-width />
            <NodePenPortChip :node :port-id="id" :direction operation="remove" :content-width />
            <NodePenPortChip v-if="isLast" :node :port-id="id" :direction operation="add" after :content-width />
        </template>
    </template>
</template>
