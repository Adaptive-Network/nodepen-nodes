<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, getGenericParameterPortTemplate } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const { NODE_INTERNAL_PADDING: PADDING, NODE_LABEL_FONT_SIZE: FONT_SIZE } = DIMENSIONS

const type = computed(() => getGenericParameterPortTemplate(props.template, 'input').typeName)
const label = computed(() => props.node.portConfigurations.input?.label ?? props.template.name)
const isEditable = useIsEditable()

const handle = computed(() => ({
    x: props.node.dimensions.width - 20,
    y: 8,
    width: 10,
    height: props.node.dimensions.height - 16,
}))

const nodeUi = useNodePenUi('node')
const controlUi = useNodePenUi('control')
</script>

<template>
    <NodePenNodeMessage :node />
    <NodePenNodeBody :node />
    <NodePenPortIcon :type :x="11" :y="6" />
    <NodePenNodeText
        :x="38"
        :y="node.dimensions.height - PADDING * 2"
        :width="node.dimensions.width - 50"
        :font-size="FONT_SIZE"
    >{{ label }}</NodePenNodeText>
    <NodePenPortHandle :node direction="input" />
    <NodePenPortHandle :node direction="output" />
    <NodePenResizeHandle v-if="isEditable" :node :side="[1, 0]" v-bind="handle" :min-width="120" :max-width="350">
        <!-- Shows while the pointer is on the node. The backdrop covers the end of a long label. -->
        <rect :class="nodeUi('resize-backdrop')" v-bind="handle" />
        <path
            :class="controlUi('line')"
            :d="`M ${handle.x + 3} ${handle.y} v ${handle.height} m 4 0 v ${-handle.height}`"
            stroke-linecap="round"
        />
    </NodePenResizeHandle>
</template>
