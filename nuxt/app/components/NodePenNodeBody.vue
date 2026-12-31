<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@nodepen/nodes/core'
import type { DocumentNode } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'

const props = defineProps<{ node: DocumentNode }>()

const ui = useNodePenUi('node')

const R = 7
const PORT_R = DIMENSIONS.NODE_PORT_RADIUS

const outline = computed(() => {
    const { width: w, height: h } = props.node.dimensions
    const left = `M ${R} 0 H`
    const corners = `H ${R} A ${R} ${R} 0 0 1 0 ${h - R} V ${R} A ${R} ${R} 0 0 1 ${R} 0 Z`

    // A node with no outputs has a square right side.
    return Object.keys(props.node.outputs).length > 0
        ? `${left} ${w - R} A ${R} ${R} 0 0 1 ${w} ${R} V ${h - R} A ${R} ${R} 0 0 1 ${w - R} ${h} ${corners}`
        : `${left} ${w} V ${h} ${corners}`
})

const ports = computed(() =>
    [...Object.keys(props.node.inputs), ...Object.keys(props.node.outputs)].flatMap((id) => {
        const anchor = props.node.anchors[id]
        return anchor ? [{ id, ...anchor }] : []
    })
)
</script>

<template>
    <path :class="ui('shadow')" :d="outline" transform="translate(0 2)" />
    <rect
        v-for="{ id, dx, dy } in ports"
        :key="id"
        :class="ui('shadow')"
        :x="dx - PORT_R"
        :y="dy - PORT_R"
        :width="PORT_R * 2"
        :height="PORT_R * 2 + 2"
        :rx="PORT_R"
    />
    <path :class="ui('body')" :d="outline" />
</template>
