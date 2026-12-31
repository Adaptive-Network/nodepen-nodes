<script setup lang="ts">
import { computed } from 'vue'
import { applyFallbackIcon, DIMENSIONS, getIconAsImage } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { useNodesStore } from '../../../composables/useNodesStore'
import { vFitText } from '../../../lib/fitText'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const {
    NODE_INTERNAL_PADDING: PADDING,
    NODE_LABEL_FONT_SIZE: FONT_SIZE,
    NODE_LABEL_ICON_SIZE: ICON_SIZE,
    NODE_LABEL_WIDTH: WIDTH,
} = DIMENSIONS

const showIcon = useNodesStore((state) => state.ui.preferences.componentLabels === 'icons')

const x = computed(() => props.node.anchors.labelDeltaX.dx)
const middle = computed(() => props.node.dimensions.height / 2)

const ui = useNodePenUi('node')
</script>

<template>
    <g data-node-label>
        <rect
            :class="ui('label')"
            :x="x - WIDTH / 2"
            :y="PADDING"
            :width="WIDTH"
            :height="node.dimensions.height - PADDING * 2"
            rx="7"
        />
        <image
            v-if="showIcon"
            :href="getIconAsImage(template)"
            :x="x - ICON_SIZE / 2"
            :y="middle - ICON_SIZE / 2"
            :width="ICON_SIZE"
            :height="ICON_SIZE"
            @error="applyFallbackIcon($event as any)"
        />
        <text
            v-else
            v-fit-text="node.dimensions.height - PADDING * 4"
            :class="ui('name')"
            :font-size="FONT_SIZE"
            :transform="`translate(${x + FONT_SIZE / 2 - 2.5} ${middle}) rotate(-90)`"
        >{{ template.nickName.toUpperCase() }}</text>
    </g>
</template>
