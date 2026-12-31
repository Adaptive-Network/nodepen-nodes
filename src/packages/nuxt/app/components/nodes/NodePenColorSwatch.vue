<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, getColorSwatchConfig } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { getCircle } from '../../lib/shapes'

const props = defineProps<{ node: DocumentNode }>()

const circle = computed(() => {
    const { width, height } = props.node.dimensions
    const r = Math.min(width, height) / 2

    return { cx: width - r, cy: height / 2, r }
})

const color = computed(() => {
    const { r, g, b } = getColorSwatchConfig(props.node)

    return `rgb(${r}, ${g}, ${b})`
})
</script>

<template>
    <NodePenNodeBody :node :outline="getCircle(circle.cx, circle.cy, circle.r)" />
    <!-- The colour is the node's value, so it is not part of the theme. -->
    <circle :cx="circle.cx" :cy="circle.cy" :r="circle.r - DIMENSIONS.NODE_INTERNAL_PADDING" :fill="color" />
    <NodePenPortHandle :node direction="output" />
</template>
