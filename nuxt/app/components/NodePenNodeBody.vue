<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@nodepen/nodes/core'
import type { DocumentNode } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { getNodeOutline } from '../lib/shapes'

const props = defineProps<{
    node: DocumentNode
    /** Svg path data. Leave it out for the usual rounded box. */
    outline?: string
}>()

const ui = useNodePenUi('node')

const PORT_R = DIMENSIONS.NODE_PORT_RADIUS

const shape = computed(() => {
    const { dimensions, outputs } = props.node

    // A node with no outputs has a square right side.
    return props.outline ?? getNodeOutline(dimensions.width, dimensions.height, 7, Object.keys(outputs).length === 0)
})

const ports = computed(() =>
    [...Object.keys(props.node.inputs), ...Object.keys(props.node.outputs)].flatMap((id) => {
        const anchor = props.node.anchors[id]
        return anchor ? [{ id, ...anchor }] : []
    })
)
</script>

<template>
    <path :class="ui('shadow')" :d="shape" transform="translate(0 2)" />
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
    <path :class="ui('body')" :d="shape" />
</template>
