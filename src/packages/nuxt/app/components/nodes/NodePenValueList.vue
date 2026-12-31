<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, getValueListConfig } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import { usePress } from '../../composables/usePress'

const props = defineProps<{ node: DocumentNode }>()

const { NODE_INTERNAL_PADDING: PADDING, NODE_LABEL_FONT_SIZE: FONT_SIZE } = DIMENSIONS

const selected = computed(() => getValueListConfig(props.node).items.find((item) => item.isSelected)?.name)

/** The middle of the small triangle on the right. */
const caretX = computed(() => props.node.dimensions.width - PADDING * 4)
const middle = computed(() => props.node.dimensions.height / 2)

const isEditable = useIsEditable()
const popup = useNodesPopup()

const listeners = usePress(({ clientX, clientY }) => {
    popup.value = {
        type: 'menu',
        target: { type: 'options', id: props.node.instanceId },
        x: clientX + 6,
        y: clientY + 6,
    }
})

const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeBody :node />
    <rect
        :class="ui('target')"
        :data-clickable="isEditable || undefined"
        :x="PADDING"
        :y="PADDING"
        :width="node.dimensions.width - PADDING * 2"
        :height="node.dimensions.height - PADDING * 2"
        rx="4"
        v-on="listeners"
    />
    <NodePenNodeText :x="PADDING * 2" :y="middle" :width="caretX - 12 - PADDING * 2" :font-size="FONT_SIZE" centred>{{ selected }}</NodePenNodeText>
    <polygon :class="ui('caret')" points="-6,-2.67 6,-2.67 0,2.67" :transform="`translate(${caretX} ${middle})`" />
    <NodePenPortHandle :node direction="output" />
</template>
