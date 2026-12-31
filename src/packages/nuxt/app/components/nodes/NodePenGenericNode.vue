<script setup lang="ts">
import { computed } from 'vue'
import type { DocumentNode, GenericConfiguration, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const ui = useNodePenUi('node')

/** The option chosen in the node's menu, shown underneath it. */
const toggle = computed(() => {
    const config = props.node.nodeConfiguration as GenericConfiguration | undefined

    return props.template.toggles.flatMap((group) => group.items).find((item) => config?.toggles?.[item.value])?.label
})
</script>

<template>
    <NodePenNodeMessage :node />
    <NodePenNodeBody :node />
    <NodePenNodeLabel :node :template />
    <NodePenPorts :node :template />
    <text
        v-if="toggle"
        :class="ui('toggle')"
        :x="node.dimensions.width / 2"
        :y="node.dimensions.height + 17"
    >{{ toggle }}</text>
</template>
