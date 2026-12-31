<script setup lang="ts">
import { computed } from 'vue'
import {
    clamp,
    createSingleValue,
    DIMENSIONS,
    expireSolution,
    getDomainParameter,
    getNumberSliderConfig,
    store,
    tryGetSingleValue,
} from '@adaptive-network/nodepen-core'
import type { DataTree, DocumentNode } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import { usePointerDrag } from '../../composables/usePointerDrag'
import { usePress } from '../../composables/usePress'

const props = defineProps<{ node: DocumentNode }>()

const {
    NODE_INTERNAL_PADDING: PADDING,
    NODE_VALUE_FONT_SIZE: FONT_SIZE,
    NUMBER_SLIDER_HANDLE_HEIGHT: HANDLE_HEIGHT,
    NUMBER_SLIDER_HANDLE_WIDTH: HANDLE_WIDTH,
    NUMBER_SLIDER_VALUE_WIDTH: VALUE_WIDTH,
} = DIMENSIONS

const RAIL_START = PADDING * 3 + VALUE_WIDTH

const config = computed(() => getNumberSliderConfig(props.node))
const isEditable = useIsEditable()

const value = computed(() => {
    const { input, output } = props.node.values

    return Number.parseFloat((tryGetSingleValue(input) ?? tryGetSingleValue(output))?.value ?? '0')
})

const middle = computed(() => props.node.dimensions.height / 2)
const railEnd = computed(() => props.node.dimensions.width - PADDING * 2)
const railWidth = computed(() => railEnd.value - RAIL_START)
const handleX = computed(
    () => RAIL_START + railWidth.value * getDomainParameter([config.value.min, config.value.max], value.value)
)

const { apply } = store.getState().dispatch

let before: { value: number; tree: DataTree | undefined }
/** The value of the last move. `props` only has it after the next render, which can be too late for `end`. */
let latest: number

const setTree = (tree: DataTree): void => {
    apply((state) => {
        const node = state.document.nodes[props.node.instanceId]

        if (node) {
            node.values.input = tree
        }
    })
}

const listeners = usePointerDrag({
    start: () => {
        before = { value: value.value, tree: props.node.values.input }
    },
    move: (dx) => {
        const { min, max, precision } = config.value
        const p = 10 ** precision
        const next = before.value + (dx / railWidth.value) * (max - min)

        latest = clamp(Math.round(next * p) / p, min, max)
        setTree(createSingleValue(latest.toFixed(precision), 'number'))
    },
    end: () => {
        if (latest !== before.value) {
            apply(expireSolution)
        }
    },
    cancel: () => {
        if (before.tree) {
            setTree(before.tree)
        }
    },
})

const popup = useNodesPopup()

const valueListeners = usePress(() => {
    popup.value = { type: 'form', form: 'number-slider', id: props.node.instanceId }
})

const valueBox = computed(() => ({
    x: PADDING,
    width: VALUE_WIDTH,
    height: props.node.dimensions.height - PADDING * 2 - 1,
    rx: 4,
}))

const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeBody :node />
    <line :class="ui('line')" :x1="RAIL_START" :y1="middle" :x2="railEnd" :y2="middle" />
    <rect
        :class="ui('grip')"
        :data-clickable="isEditable || undefined"
        :x="handleX - HANDLE_WIDTH / 2"
        :y="middle - HANDLE_HEIGHT / 2"
        :width="HANDLE_WIDTH"
        :height="HANDLE_HEIGHT"
        rx="2"
        v-on="listeners"
    />
    <NodePenPortHandle :node direction="output" />
    <rect v-for="y in [0, 1]" :key="y" :class="ui('box')" v-bind="valueBox" :y="PADDING + y" :data-clickable="isEditable || undefined" v-on="valueListeners" />
    <NodePenNodeText
        :x="PADDING * 2"
        :y="PADDING + valueBox.height - PADDING * 1.5"
        :width="VALUE_WIDTH - PADDING * 2"
        :font-size="FONT_SIZE"
        align="middle"
    >{{ value.toFixed(config.precision) }}</NodePenNodeText>
    <NodePenResizeHandle
        v-if="isEditable"
        :node
        :side="[-1, 0]"
        :x="-10"
        :y="0"
        :width="20"
        :height="node.dimensions.height"
        :min-width="100"
    />
</template>
