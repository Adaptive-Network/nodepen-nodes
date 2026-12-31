<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { useNodePort } from '../../../composables/useNodePort'

/** A port without a label. Most node types that have one input or output call it `input` or `output`. */
const props = defineProps<{ node: DocumentNode; direction: 'input' | 'output'; portId?: string }>()

const { NODE_PORT_LABEL_FONT_SIZE: FONT_SIZE, NODE_PORT_RADIUS: RADIUS } = DIMENSIONS

const id = computed(() => props.portId ?? props.direction)
const anchor = computed(() => props.node.anchors[id.value])

/** The invisible area that reacts to the pointer reaches further out than the handle. */
const target = {
    x: props.direction === 'input' ? -RADIUS - 18 : -RADIUS,
    y: -RADIUS - FONT_SIZE,
    width: RADIUS + 18,
    height: (RADIUS + FONT_SIZE) * 2,
}

const listeners = useNodePort(() => ({
    nodeInstanceId: props.node.instanceId,
    portInstanceId: id.value,
    direction: props.direction,
}))

const ui = useNodePenUi('port')
</script>

<template>
    <g
        v-if="anchor"
        :data-port-id="id"
        :data-direction="direction"
        :transform="`translate(${anchor.dx} ${anchor.dy})`"
        v-on="listeners"
    >
        <circle :class="ui('handle')" :r="RADIUS" />
        <rect v-bind="target" fill="none" pointer-events="all" />
    </g>
</template>
