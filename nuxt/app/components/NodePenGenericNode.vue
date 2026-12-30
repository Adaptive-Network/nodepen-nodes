<script setup lang="ts">
import { computed } from 'vue'
import { getFallbackPortTemplate } from '@nodepen/nodes/core'
import type { DocumentNode, GenericConfiguration, NodeTemplate, PortTemplate } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const ui = useNodePenUi('node')

const ports = computed(() => {
    const { inputs, outputs } = props.node

    const getPorts = (direction: 'input' | 'output', ids: Record<string, number>, templates: PortTemplate[]) =>
        Object.entries(ids).map(([id, order]) => ({
            id,
            direction,
            template: templates[order] ?? getFallbackPortTemplate(props.template, direction, order),
        }))

    return [
        ...getPorts('input', inputs, props.template.inputs),
        ...getPorts('output', outputs, props.template.outputs),
    ]
})

/** The option chosen in the node's menu, shown underneath it. */
const toggle = computed(() => {
    const config = props.node.nodeConfiguration as GenericConfiguration | undefined

    return props.template.toggles.flatMap((group) => group.items).find((item) => config?.toggles?.[item.value])?.label
})
</script>

<template>
    <NodePenNodeBody :node />
    <NodePenNodeLabel :node :template />
    <NodePenPort
        v-for="port in ports"
        :key="port.id"
        :node
        :port-id="port.id"
        :direction="port.direction"
        :template="port.template"
    />
    <text
        v-if="toggle"
        :class="ui('toggle')"
        :x="node.dimensions.width / 2"
        :y="node.dimensions.height + 17"
    >{{ toggle }}</text>
</template>
