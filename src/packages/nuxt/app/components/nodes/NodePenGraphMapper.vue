<script setup lang="ts">
import { computed, shallowRef, useId } from 'vue'
import { DIMENSIONS, expireSolution, getLine, getSquareIntersection, store } from '@adaptive-network/nodepen-core'
import type { DocumentNode, GraphMapperConfig, GraphMapperGrip } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'

const props = defineProps<{ node: DocumentNode }>()

const { NODE_INTERNAL_PADDING: PADDING, NODE_PORT_RADIUS: RADIUS } = DIMENSIONS

const OFFSET = PADDING * 2

const config = computed(() => props.node.nodeConfiguration as GraphMapperConfig | undefined)

/** Where the grips are during a drag. The document only gets the last ones. */
const dragged = shallowRef<GraphMapperGrip[] | null>(null)
const grips = computed(() => dragged.value ?? config.value?.grips ?? [])

const size = computed(() => ({
    width: props.node.dimensions.width - OFFSET * 2,
    height: props.node.dimensions.height - OFFSET * 2,
}))

/** Grips go from 0 to 1, with 0 at the bottom. */
const toPosition = ({ x, y }: GraphMapperGrip): [x: number, y: number] => [
    x * size.value.width,
    (1 - y) * size.value.height,
]

const graph = computed(() => {
    const [a, b, c, d] = grips.value

    if (config.value?.graphType === 'bezier' && a && b && c && d) {
        const [start, startHandle, endHandle, end] = [a, b, c, d].map(toPosition)

        return {
            curve: `M ${start} C ${startHandle} ${endHandle} ${end}`,
            handles: `M ${start} L ${startHandle} M ${end} L ${endHandle}`,
        }
    }

    if (config.value?.graphType === 'linear' && a && b) {
        // The line through both grips, extended to the edges of the box.
        const { from, to } = a.x === b.x
            ? { from: { x: a.x, y: 0 }, to: { x: a.x, y: 1 } }
            : getSquareIntersection(getLine(a, b))

        return from && to ? { curve: `M ${toPosition(from)} L ${toPosition(to)}` } : null
    }

    return null
})

const hasGraph = computed(() => config.value?.graphType === 'bezier' || config.value?.graphType === 'linear')

/** The ends of a curve stay on the left and right edge. */
const getFixedX = (i: number): number | undefined =>
    config.value?.graphType === 'bezier' ? { 0: 0, 3: 1 }[i] : undefined

const onMove = (i: number, grip: GraphMapperGrip): void => {
    dragged.value = grips.value.map((current, j) => (i === j ? grip : current))
}

const onEnd = (): void => {
    const next = dragged.value

    store.getState().dispatch.apply((state) => {
        const current = state.document.nodes[props.node.instanceId]?.nodeConfiguration as GraphMapperConfig | undefined

        if (current && next) {
            current.grips = next
            expireSolution(state)
        }
    })

    dragged.value = null
}

const maskId = useId()
const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeBody :node />
    <g :transform="`translate(${OFFSET} ${OFFSET})`">
        <rect :class="ui('box')" :width="size.width" :height="size.height" />
        <mask :id="maskId" maskUnits="userSpaceOnUse" x="-1" y="-1" :width="size.width + 2" :height="size.height + 2">
            <!-- In a mask, white means visible. It is not a theme colour. -->
            <rect x="-1" y="-1" :width="size.width + 2" :height="size.height + 2" fill="#fff" />
        </mask>
        <template v-if="graph">
            <!-- A light outline under each line keeps it apart from what it crosses. -->
            <g :mask="`url(#${maskId})`">
                <path v-if="graph.handles" :class="ui('gap')" :d="graph.handles" stroke-linecap="square" />
                <path :class="ui('gap')" :d="graph.curve" stroke-linecap="round" />
            </g>
            <path :class="ui('line')" :d="graph.curve" stroke-linecap="round" />
            <path v-if="graph.handles" :class="ui('line')" :d="graph.handles" stroke-dasharray="2 4" />
        </template>
        <path
            v-else-if="!hasGraph"
            :class="ui('mark')"
            stroke-width="2"
            :transform="`translate(${size.width / 2 - 12} ${size.height / 2 - 12})`"
            d="M6.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM18.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
        />
        <template v-for="(grip, i) in grips" :key="i">
            <g :mask="`url(#${maskId})`">
                <circle
                    :class="ui('grip-backdrop')"
                    :cx="toPosition(grip)[0]"
                    :cy="toPosition(grip)[1]"
                    :r="RADIUS + 3"
                />
            </g>
            <NodePenGraphMapperGrip
                :grip
                :size
                :fixed-x="getFixedX(i)"
                @move="onMove(i, $event)"
                @end="onEnd"
                @cancel="dragged = null"
            />
        </template>
    </g>
    <NodePenPortHandle :node direction="input" />
    <NodePenPortHandle :node direction="output" />
</template>
