<script setup lang="ts">
import { computed } from 'vue'
import { getNodeTypeForTemplate } from '@nodepen/nodes/core'
import { useNodesStore } from '../composables/useNodesStore'

const props = defineProps<{ id: string }>()

const node = useNodesStore((state) => state.document.nodes[props.id])
const template = useNodesStore((state) => state.templates[state.document.nodes[props.id]?.templateId ?? ''])
const isSelected = useNodesStore((state) => state.registry.selection.nodes.includes(props.id))

const type = computed(() => getNodeTypeForTemplate(template.value))
</script>

<template>
    <g
        v-if="node && template"
        :data-node-id="id"
        :data-node-type="type"
        :data-selected="isSelected || undefined"
        :data-hidden="(type === 'generic-node' && !node.status.isVisible) || undefined"
        :transform="`translate(${node.position.x} ${node.position.y})`"
    >
        <NodePenGenericNode v-if="type === 'generic-node'" :node :template />
        <!-- Every other type is a named box until its own component is ported. -->
        <NodePenPlaceholderNode v-else :node :template />
    </g>
</template>
