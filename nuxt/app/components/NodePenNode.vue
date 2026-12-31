<script setup lang="ts">
import { useNodesStore } from '../composables/useNodesStore'

const props = defineProps<{ id: string }>()

const node = useNodesStore((state) => state.document.nodes[props.id])
const template = useNodesStore((state) => state.templates[node.value?.templateId ?? ''])
</script>

<template>
    <g v-if="node" :data-node-id="id" :transform="`translate(${node.position.x} ${node.position.y})`">
        <rect class="np-node-shadow" y="2" rx="7" :width="node.dimensions.width" :height="node.dimensions.height" />
        <rect class="np-node-body" rx="7" :width="node.dimensions.width" :height="node.dimensions.height" />
        <text class="np-node-label" :x="node.dimensions.width / 2" :y="node.dimensions.height / 2">
            {{ template?.nickName ?? template?.name }}
        </text>
    </g>
</template>
