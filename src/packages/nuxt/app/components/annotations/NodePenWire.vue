<script setup lang="ts">
import { computed } from 'vue'
import { addDocumentNode, COMPONENTS, createInstance, expireSolution, getWirePath, store } from '@adaptive-network/nodepen-core'
import type { NodePortReference } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodePosition } from '../../composables/useNodePosition'
import { useNodesStore } from '../../composables/useNodesStore'
import { fromCentre, toWorld } from '../../lib/canvas'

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

/** Puts a relay in the wire, so that you can lead it around something. */
const addRelay = (e: MouseEvent): void => {
    const { app, dispatch, templates } = store.getState()
    const template = templates[COMPONENTS.GH.RELAY] ?? templates[COMPONENTS.GHZ.RELAY]

    if (!app.flags.isEditable || !template) {
        return
    }

    const relay = createInstance(template)
    const { x, y } = toWorld(fromCentre(e))
    const { from, to } = props

    relay.position = { x: x - relay.dimensions.width / 2, y: y - relay.dimensions.height / 2 }
    relay.sources.input = [{ ...from }]

    dispatch.apply((state) => {
        const node = state.document.nodes[to.nodeInstanceId]

        if (!node) {
            return
        }

        addDocumentNode(state, relay)
        node.sources[to.portInstanceId] = (node.sources[to.portInstanceId] ?? []).map((source) =>
            source.nodeInstanceId === from.nodeInstanceId && source.portInstanceId === from.portInstanceId
                ? { nodeInstanceId: relay.instanceId, portInstanceId: 'output' }
                : source
        )
        expireSolution(state)
    })
}

const ui = useNodePenUi('wire')
</script>

<template>
    <g v-if="path" :data-structure="structure" :data-selected="isSelected || undefined">
        <path :class="ui('line')" :d="path" />
        <!-- Lists and trees are drawn as a hollow wire: a second, thinner line on top. -->
        <path v-if="structure === 'list' || structure === 'tree'" :class="ui('core')" :d="path" />
        <!-- Wider than the wire, to make it easy to hit. -->
        <path :class="ui('target')" :d="path" @pointerdown.left.stop @dblclick.stop="addRelay" />
    </g>
</template>
