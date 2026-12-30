<script setup lang="ts">
import { computed } from 'vue'
import { getNodeTypeForTemplate, store } from '@nodepen/nodes/core'
import { useNodePosition } from '../composables/useNodePosition'
import { useNodesStore } from '../composables/useNodesStore'
import { useSelectionDrag } from '../composables/useSelectionDrag'

const props = defineProps<{ id: string }>()

const node = useNodesStore((state) => state.document.nodes[props.id])
const template = useNodesStore((state) => state.templates[state.document.nodes[props.id]?.templateId ?? ''])
const isSelected = useNodesStore((state) => state.registry.selection.nodes.includes(props.id))
const position = useNodePosition(() => props.id)

const type = computed(() => getNodeTypeForTemplate(template.value))

const listeners = useSelectionDrag((mode) => {
    // Pressing a node that is already selected keeps the whole selection, so that you can drag it.
    if (mode !== 'set' || !isSelected.value) {
        store.getState().dispatch.selectNodes([props.id], mode)
    }
})
</script>

<template>
    <g
        v-if="node && template && position"
        :data-node-id="id"
        :data-node-type="type"
        :data-selected="isSelected || undefined"
        :data-hidden="(type === 'generic-node' && !node.status.isVisible) || undefined"
        :transform="`translate(${position.x} ${position.y})`"
        v-on="listeners"
    >
        <NodePenProvisionalNode v-if="node.status.isProvisional" :node />
        <NodePenGenericNode v-else-if="type === 'generic-node'" :node :template />
        <!-- Every other type is a named box until its own component is ported. -->
        <NodePenPlaceholderNode v-else :node :template />
    </g>
</template>
