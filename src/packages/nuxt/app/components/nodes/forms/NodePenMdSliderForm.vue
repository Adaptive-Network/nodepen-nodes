<script setup lang="ts">
import { ref } from 'vue'
import { clamp, createSingleValue, tryGetSingleValue } from '@adaptive-network/nodepen-core'
import type { DocumentNode, MDSliderConfig } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { parseDomain, toText } from '../../../lib/domain'
import { editNode } from '../../../lib/edit'

const props = defineProps<{ node: DocumentNode }>()
const emit = defineEmits<{ close: [] }>()

const { x = { min: 0, max: 1 }, y = { min: 0, max: 1 } } = (props.node.nodeConfiguration ?? {}) as Partial<MDSliderConfig>
const xText = ref(toText(x))
const yText = ref(toText(y))

const save = (): void => {
    const nextX = parseDomain(xText.value, x)
    const nextY = parseDomain(yText.value, y)

    editNode(props.node.instanceId, (node) => {
        node.nodeConfiguration = { ...(node.nodeConfiguration as MDSliderConfig), x: nextX, y: nextY }

        // Keep the point inside the new ranges.
        const [px = '0', py = '0', pz = '0'] = (tryGetSingleValue(node.values.input)?.value ?? '').split(',')
        const point = [
            clamp(Number.parseFloat(px) || 0, nextX.min, nextX.max),
            clamp(Number.parseFloat(py) || 0, nextY.min, nextY.max),
            pz.trim(),
        ]

        node.values.input = createSingleValue(point.join(), 'point')
    })
    emit('close')
}

const ui = useNodePenUi('dialog')
</script>

<template>
    <NodePenDialog label="Slider range" :width="320" @submit="save" @close="$emit('close')">
        <div :class="ui('section')">
            <NodePenDomainFields v-model="xText" label="X Domain" :fallback="x" />
            <NodePenDomainFields v-model="yText" label="Y Domain" :fallback="y" />
        </div>
    </NodePenDialog>
</template>
