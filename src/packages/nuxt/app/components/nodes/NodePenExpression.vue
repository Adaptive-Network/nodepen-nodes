<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@adaptive-network/nodepen-core'
import type { DocumentNode, ExpressionConfig, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { vFitText } from '../../lib/fitText'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const {
    EXPRESSION_CONTENT_HEIGHT: HEIGHT,
    EXPRESSION_CONTENT_WIDTH: WIDTH,
    EXPRESSION_FONT_SIZE: FONT_SIZE,
    NODE_INTERNAL_PADDING: PADDING,
} = DIMENSIONS

const TEXT_ROOM = WIDTH - PADDING * 4

/** How many characters fit, at an estimated 0.6 of the font size each. */
const MAX_LENGTH = Math.floor(TEXT_ROOM / (FONT_SIZE * 0.6))

const text = computed(() => {
    const { expression = '' } = (props.node.nodeConfiguration ?? {}) as Partial<ExpressionConfig>

    return expression.length > MAX_LENGTH ? `${expression.slice(0, MAX_LENGTH - 1)}…` : expression
})

const controlUi = useNodePenUi('control')
const nodeUi = useNodePenUi('node')
</script>

<template>
    <NodePenNodeMessage :node />
    <NodePenNodeBody :node />
    <g :transform="`translate(${node.anchors.labelDeltaX.dx} ${node.dimensions.height / 2})`">
        <rect
            v-for="y in [0, 1]"
            :key="y"
            :class="controlUi('box')"
            :x="-WIDTH / 2"
            :y="y - HEIGHT / 2"
            :width="WIDTH"
            :height="HEIGHT"
            rx="4"
        />
        <text v-fit-text="TEXT_ROOM" :class="nodeUi('text')" y="1" :font-size="FONT_SIZE" text-anchor="middle" dominant-baseline="central">{{ text }}</text>
    </g>
    <NodePenPorts :node :template plain :content-width="WIDTH" />
</template>
