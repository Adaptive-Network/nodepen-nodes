<script setup lang="ts">
import { computed, useId } from 'vue'
import { clamp, getGradientControlAreaExtents } from '@adaptive-network/nodepen-core'
import type { DocumentNode, GradientConfig, GradientGripColor, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import { usePress } from '../../composables/usePress'
import { getPorts } from '../../lib/ports'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const area = computed(() => getGradientControlAreaExtents(props.node, props.template, { x: 0, y: 0 }))

const toRgb = ({ r, g, b }: GradientGripColor): string => `rgb(${r}, ${g}, ${b})`

/** A grip can have a different colour on each side, so it becomes two stops in the same place. */
const stops = computed(() => {
    const { grips = [] } = (props.node.nodeConfiguration ?? {}) as Partial<GradientConfig>

    return [...grips]
        .sort((a, b) => a.position - b.position)
        .flatMap(({ position, colorLeft, colorRight }) =>
            [colorLeft, colorRight].map((color) => ({ offset: clamp(position, 0, 1), color: toRgb(color) }))
        )
})

const inputs = computed(() => getPorts(props.node, props.template, ['input']))

const isEditable = useIsEditable()
const popup = useNodesPopup()

const listeners = usePress(() => {
    popup.value = { type: 'form', form: 'gradient', id: props.node.instanceId }
})

const gradientId = useId()
const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeMessage :node />
    <NodePenNodeBody :node />
    <g :data-clickable="isEditable || undefined" v-on="listeners">
        <rect
            v-for="y in [0, 1]"
            :key="y"
            :class="ui('box')"
            :x="area.x"
            :y="area.y + y"
            :width="area.width"
            :height="area.height"
            rx="4"
        />
        <template v-if="stops.length > 0">
            <linearGradient :id="gradientId">
                <stop v-for="({ offset, color }, i) in stops" :key="i" :offset :stop-color="color" />
            </linearGradient>
            <rect
                :x="area.x + 3"
                :y="area.y + 4"
                :width="Math.max(area.width - 6, 0)"
                :height="area.height - 6"
                rx="2"
                :fill="`url(#${gradientId})`"
            />
        </template>
    </g>
    <NodePenPort
        v-for="port in inputs"
        :key="port.id"
        :node
        :port-id="port.id"
        :direction="port.direction"
        :template="port.template"
        plain
    />
    <NodePenPortHandle v-for="(_, id) in node.outputs" :key="id" :node direction="output" :port-id="String(id)" />
</template>
