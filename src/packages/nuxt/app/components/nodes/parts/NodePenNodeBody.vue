<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'

const props = defineProps<{
    node: DocumentNode
    /** Svg path data. Leave it out for the usual rounded box. */
    outline?: string
    /** Round the right side too when there are no outputs. */
    rounded?: boolean
}>()

const ui = useNodePenUi('node')

const PORT_R = DIMENSIONS.NODE_PORT_RADIUS

/** A node with no outputs has a square right side. This covers the round corners there. */
const squareSide = computed(() => {
    const { dimensions: { width, height }, outputs } = props.node

    return props.rounded || Object.keys(outputs).length > 0 ? null : `M ${width / 2} 0 H ${width} V ${height} H ${width / 2}`
})

const ports = computed(() =>
    [...Object.keys(props.node.inputs), ...Object.keys(props.node.outputs)].flatMap((id) => {
        const anchor = props.node.anchors[id]
        return anchor ? [{ id, ...anchor }] : []
    })
)
</script>

<template>
    <path v-if="outline" :class="ui('shadow')" :d="outline" transform="translate(0 2)" />
    <template v-else>
        <rect :class="[ui('shadow'), ui('box')]" v-bind="node.dimensions" rx="7" transform="translate(0 2)" />
        <path v-if="squareSide" :class="ui('shadow')" :d="squareSide" transform="translate(0 2)" />
    </template>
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
    <path v-if="outline" :class="ui('body')" :d="outline" />
    <template v-else>
        <rect :class="[ui('body'), ui('box')]" v-bind="node.dimensions" rx="7" />
        <path v-if="squareSide" :class="ui('body')" :d="squareSide" />
    </template>
</template>
