<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, getScriptNodeLanguage } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { vFitText } from '../../lib/fitText'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const { NODE_LABEL_WIDTH: SIZE, SCRIPTING_COMPONENT_LABEL_FONT_SIZE: FONT_SIZE } = DIMENSIONS

const label = computed(() => {
    const language = getScriptNodeLanguage(props.template.guid)

    return language ? { csharp: 'C#', python3: 'PY' }[language] : props.template.nickName.toUpperCase()
})

const ui = useNodePenUi('node')
</script>

<template>
    <NodePenNodeMessage :node />
    <NodePenNodeBody :node />
    <g data-node-label :transform="`translate(${node.anchors.labelDeltaX.dx} ${node.dimensions.height / 2})`">
        <rect :class="ui('label')" :x="-SIZE / 2" :y="-SIZE / 2" :width="SIZE" :height="SIZE" rx="7" />
        <text v-fit-text="SIZE - 8" :class="ui('text')" :font-size="FONT_SIZE" text-anchor="middle" dominant-baseline="central">{{ label }}</text>
    </g>
    <NodePenPorts :node :template plain />
</template>
