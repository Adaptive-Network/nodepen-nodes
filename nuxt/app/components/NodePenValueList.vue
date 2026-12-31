<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, getValueListConfig } from '@nodepen/nodes/core'
import type { DocumentNode } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'

const props = defineProps<{ node: DocumentNode }>()

const { NODE_INTERNAL_PADDING: PADDING, NODE_LABEL_FONT_SIZE: FONT_SIZE } = DIMENSIONS

const selected = computed(() => getValueListConfig(props.node).items.find((item) => item.isSelected)?.name)

/** The middle of the small triangle on the right. */
const caretX = computed(() => props.node.dimensions.width - PADDING * 4)
const middle = computed(() => props.node.dimensions.height / 2)

const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeBody :node />
    <NodePenNodeText :x="PADDING * 2" :y="middle" :width="caretX - 12 - PADDING * 2" :font-size="FONT_SIZE" centred>{{ selected }}</NodePenNodeText>
    <polygon :class="ui('caret')" points="-6,-2.67 6,-2.67 0,2.67" :transform="`translate(${caretX} ${middle})`" />
    <NodePenPortHandle :node direction="output" />
</template>
