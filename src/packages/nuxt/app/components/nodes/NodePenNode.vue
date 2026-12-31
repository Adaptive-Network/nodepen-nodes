<script setup lang="ts">
import { computed } from 'vue'
import {
    getGenericParameterPortTemplate,
    getNodeTypeForTemplate,
    PARAMS,
    store,
    tryGetTemplate,
} from '@adaptive-network/nodepen-core'
import { useNodePosition } from '../../composables/useNodePosition'
import { useNodesStore } from '../../composables/useNodesStore'
import { useSelectionDrag } from '../../composables/useSelectionDrag'

const props = defineProps<{ id: string }>()

/** Clusters are not in the templates that the app passes in. */
const CLUSTER_TEMPLATE = tryGetTemplate('cluster')

const node = useNodesStore((state) => state.document.nodes[props.id])
const template = useNodesStore((state) => {
    const templateId = state.document.nodes[props.id]?.templateId ?? ''

    return templateId === 'cluster' ? CLUSTER_TEMPLATE : state.templates[templateId]
})
const isSelected = useNodesStore((state) => state.registry.selection.nodes.includes(props.id))

/** The colour of someone else who has this node selected. */
const presenceColor = useNodesStore(({ presence: { selection, sessionId, sessions } }) => {
    const id = Object.keys(selection).find((id) => id !== sessionId && selection[id]!.includes(props.id))

    return id === undefined ? undefined : sessions[id]?.color
})
const position = useNodePosition(() => props.id)

const type = computed(() => getNodeTypeForTemplate(template.value))

/** Only nodes that can show something in the 3D model look different when they are hidden. */
const canHide = computed(() => {
    switch (type.value) {
        case 'generic-node':
        case 'expression':
        case 'script':
        case 'cluster':
        case 'relay':
            return true
        case 'generic-parameter': {
            const { typeName } = getGenericParameterPortTemplate(template.value!, 'output')

            return typeName === 'data' || (PARAMS.GEOMETRY as readonly string[]).includes(typeName)
        }
        default:
            return false
    }
})

const listeners = useSelectionDrag((mode) => {
    // Pressing a node that is already selected keeps the whole selection, so that you can drag it.
    if (mode !== 'set' || !isSelected.value) {
        store.getState().dispatch.selectNodes([props.id], mode)
    }
})
</script>

<template>
    <g
        v-if="node && template && position"
        :data-node-id="id"
        :data-node-type="type"
        :data-selected="isSelected || undefined"
        :data-hidden="(canHide && !node.status.isVisible) || undefined"
        :data-presence="presenceColor ? '' : undefined"
        :style="{ '--np-presence-color': presenceColor }"
        :transform="`translate(${position.x} ${position.y})`"
        v-on="listeners"
    >
        <NodePenProvisionalNode v-if="node.status.isProvisional" :node />
        <NodePenGenericNode v-else-if="type === 'generic-node'" :node :template />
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
    </g>
</template>
