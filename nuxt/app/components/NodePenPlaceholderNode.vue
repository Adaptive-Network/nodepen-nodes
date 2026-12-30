<script setup lang="ts">
import { computed } from 'vue'
import type { DocumentNode, NodeTemplate } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const node = useNodePenUi('node')

const anchors = computed(() =>
    (['input', 'output'] as const).flatMap((id) => {
        const anchor = props.node.anchors[id]
        return anchor ? [{ id, ...anchor }] : []
    })
)
</script>

<template>
    <NodePenNodeBody :node="props.node" />
    <text
        :class="node('placeholder')"
        :x="props.node.dimensions.width / 2"
        :y="props.node.dimensions.height / 2"
    >{{ template.nickName }}</text>
    <NodePenPortHandle
        v-for="{ id, dx, dy } in anchors"
        :key="id"
        :node-id="props.node.instanceId"
        :port-id="id"
        :dx
        :dy
    />
</template>
