<script setup lang="ts">
import { computed } from 'vue'
import { getRoundedRectangleDash } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'

/** A moving outline, for a copy that is not in the document yet. */
const props = defineProps<{ node: DocumentNode }>()

const zoom = useNodesStore((state) => state.camera.zoom)

const dash = computed(() => {
    const { width, height } = props.node.dimensions

    return getRoundedRectangleDash(9, 6, width, height, 7, zoom.value)
})

const ui = useNodePenUi('node')
</script>

<template>
    <rect
        :class="ui('provisional')"
        :width="node.dimensions.width"
        :height="node.dimensions.height"
        rx="7"
        pointer-events="none"
        vector-effect="non-scaling-stroke"
        :stroke-dasharray="dash.strokeDasharray"
        :stroke-dashoffset="dash.strokeDashoffset"
    />
</template>
