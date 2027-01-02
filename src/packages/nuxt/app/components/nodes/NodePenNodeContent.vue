<script setup lang="ts">
import { computed } from 'vue'
import { getNodeTypeForTemplate } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'

/** What a node looks like, from its own top left corner. */
const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const type = computed(() => getNodeTypeForTemplate(props.template))
</script>

<template>
    <NodePenGenericNode v-if="type === 'generic-node'" :node :template />
    <NodePenGenericParameter v-else-if="type === 'generic-parameter'" :node :template />
    <NodePenNumberSlider v-else-if="type === 'number-slider'" :node />
    <NodePenMdSlider v-else-if="type === 'md-slider'" :node />
    <NodePenGraphMapper v-else-if="type === 'graph-mapper'" :node />
    <NodePenPanel v-else-if="type === 'panel'" :node :template />
    <NodePenValueList v-else-if="type === 'value-list'" :node />
    <NodePenBooleanToggle v-else-if="type === 'boolean-toggle'" :node :template />
    <NodePenColorSwatch v-else-if="type === 'color-swatch'" :node />
    <NodePenColorGradient v-else-if="type === 'color-gradient'" :node :template />
    <NodePenRelay v-else-if="type === 'relay'" :node />
    <NodePenExpression v-else-if="type === 'expression'" :node :template />
    <NodePenScript v-else-if="type === 'script'" :node :template />
    <NodePenCluster v-else-if="type === 'cluster'" :node />
    <NodePenPlaceholderNode v-else :node :template />
</template>
