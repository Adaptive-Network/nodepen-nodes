<script setup lang="ts">
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'

/** A named box, for a node type that the layer does not know. */
defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const ui = useNodePenUi('node')
</script>

<template>
    <NodePenNodeBody :node />
    <text
        :class="ui('placeholder')"
        :x="node.dimensions.width / 2"
        :y="node.dimensions.height / 2"
    >{{ template.nickName }}</text>
    <NodePenPortHandle :node direction="input" />
    <NodePenPortHandle :node direction="output" />
</template>
