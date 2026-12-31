<script setup lang="ts">
import type { DocumentNode } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { getNodeOutline } from '../lib/shapes'

defineProps<{ node: DocumentNode }>()

const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeBody :node :outline="getNodeOutline(node.dimensions.width, node.dimensions.height, 4)" />
    <!-- An arrow drawn on a 10 by 10 grid, as high as the node. -->
    <path
        :class="ui('mark')"
        d="M 5 3 L 7 5 L 5 7"
        :transform="`translate(${(node.dimensions.width - node.dimensions.height) / 2 - 1} 0) scale(${node.dimensions.height / 10})`"
        stroke-width="1"
    />
    <NodePenPortHandle :node direction="input" />
    <NodePenPortHandle :node direction="output" />
</template>
