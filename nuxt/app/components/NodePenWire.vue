<script setup lang="ts">
import { computed } from 'vue'
import { getWirePath } from '@nodepen/nodes/core'
import type { NodePortReference } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { useNodePosition } from '../composables/useNodePosition'
import { useNodesStore } from '../composables/useNodesStore'

const props = defineProps<{ from: NodePortReference; to: NodePortReference }>()

const start = useNodePosition(() => props.from.nodeInstanceId)
const end = useNodePosition(() => props.to.nodeInstanceId)

const startAnchor = useNodesStore((state) => state.document.nodes[props.from.nodeInstanceId]?.anchors[props.from.portInstanceId])
const endAnchor = useNodesStore((state) => state.document.nodes[props.to.nodeInstanceId]?.anchors[props.to.portInstanceId])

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
    if (!start.value || !end.value || !startAnchor.value || !endAnchor.value) {
        return null
    }

    return getWirePath(
        { x: start.value.x + startAnchor.value.dx, y: start.value.y + startAnchor.value.dy },
        { x: end.value.x + endAnchor.value.dx, y: end.value.y + endAnchor.value.dy }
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
