<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, expireSolution, getBooleanToggleConfig, store } from '@adaptive-network/nodepen-core'
import type { BooleanToggleConfig, DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { usePress } from '../../composables/usePress'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const { BOOLEAN_TOGGLE_SWITCH_SIZE: SIZE, NODE_INTERNAL_PADDING: PADDING, NODE_LABEL_FONT_SIZE: FONT_SIZE } = DIMENSIONS

const value = computed(() => getBooleanToggleConfig(props.node).value)
const label = computed(() => props.node.portConfigurations.input?.label ?? props.template.nickName)
const isEditable = useIsEditable()

const listeners = usePress(() => {
    store.getState().dispatch.apply((state) => {
        const node = state.document.nodes[props.node.instanceId]

        if (node) {
            node.nodeConfiguration = { value: !value.value } satisfies BooleanToggleConfig
            expireSolution(state)
        }
    })
})

const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeBody :node />
    <NodePenNodeText
        :x="PADDING * 2"
        :y="node.dimensions.height / 2"
        :width="node.dimensions.width - SIZE - PADDING * 4"
        :font-size="FONT_SIZE"
        centred
    >{{ label }}</NodePenNodeText>
    <g
        :data-clickable="isEditable || undefined"
        :transform="`translate(${node.dimensions.width - PADDING * 2 - SIZE} ${(node.dimensions.height - SIZE) / 2})`"
        v-on="listeners"
    >
        <rect :class="ui('box')" :width="SIZE" :height="SIZE" rx="4" />
        <polyline
            v-if="value"
            :class="ui('mark')"
            points=".22,.55 .42,.75 .8,.25"
            :transform="`scale(${SIZE})`"
            :stroke-width="2.5 / SIZE"
        />
    </g>
    <NodePenPortHandle :node direction="output" />
</template>
