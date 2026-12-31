<script setup lang="ts">
import { computed } from 'vue'
import { CAMERA } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'

const PATTERN_ID = 'np-grid-pattern'
const EXTENT = 10_000

const zoom = useNodesStore((state) => state.camera.zoom)

// Fewer lines when zoomed out, more when zoomed in.
const spacing = computed(() => {
    if (zoom.value > CAMERA.ZOOM_BREAKPOINT_NEAR) return 50
    if (zoom.value > CAMERA.ZOOM_BREAKPOINT_FAR) return 100
    return 200
})

const ui = useNodePenUi('grid')
</script>

<template>
    <defs>
        <pattern :id="PATTERN_ID" :width="spacing" :height="spacing" patternUnits="userSpaceOnUse">
            <path :class="ui('line')" :d="`M ${spacing} 0 L 0 0 0 ${spacing}`" :stroke-width="1.1 / zoom" />
        </pattern>
    </defs>
    <rect :width="EXTENT + 1.1" :height="EXTENT + 1.1" :fill="`url(#${PATTERN_ID})`" />
</template>
