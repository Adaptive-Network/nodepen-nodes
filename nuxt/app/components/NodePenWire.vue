<script setup lang="ts">
import { computed } from 'vue'
import { getWirePath } from '@nodepen/nodes/core'
import type { NodePortReference } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { useNodesStore } from '../composables/useNodesStore'

const props = defineProps<{ from: NodePortReference; to: NodePortReference }>()

const fromNode = useNodesStore((state) => state.document.nodes[props.from.nodeInstanceId])
const toNode = useNodesStore((state) => state.document.nodes[props.to.nodeInstanceId])

const isSelected = useNodesStore(({ registry: { selection } }) =>
    selection.nodes.includes(props.from.nodeInstanceId) || selection.nodes.includes(props.to.nodeInstanceId)
)

const structure = useNodesStore((state) => {
    const { nodeInstanceId, portInstanceId } = props.from
    const solved = state.solution.data?.nodeSolutionData?.[nodeInstanceId]?.portSolutionData?.[portInstanceId]?.dataTree
    const saved = state.document.nodes[nodeInstanceId]?.values[portInstanceId]

    return (solved ?? saved)?.stats?.treeStructure ?? 'single'
})

const path = computed(() => {
    const start = fromNode.value?.anchors[props.from.portInstanceId]
    const end = toNode.value?.anchors[props.to.portInstanceId]

    if (!fromNode.value || !toNode.value || !start || !end) {
        return null
    }

    return getWirePath(
        { x: fromNode.value.position.x + start.dx, y: fromNode.value.position.y + start.dy },
        { x: toNode.value.position.x + end.dx, y: toNode.value.position.y + end.dy }
    )
})

const ui = useNodePenUi('wire')
</script>

<template>
    <g v-if="path" :data-structure="structure" :data-selected="isSelected || undefined">
        <path :class="ui('line')" :d="path" />
        <!-- Lists and trees are drawn as a hollow wire: a second, thinner line on top. -->
        <path v-if="structure === 'list' || structure === 'tree'" :class="ui('core')" :d="path" />
    </g>
</template>
