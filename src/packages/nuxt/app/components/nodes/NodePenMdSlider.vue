<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import {
    clamp,
    createSingleValue,
    DIMENSIONS,
    expireSolution,
    getDomainParameter,
    getDomainValue,
    store,
    tryGetSingleValue,
} from '@adaptive-network/nodepen-core'
import type { DocumentNode, MDSliderConfig } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { usePointerDrag } from '../../composables/usePointerDrag'
import type { Point } from '../../lib/canvas'

const props = defineProps<{ node: DocumentNode }>()

const { NODE_INTERNAL_PADDING: PADDING, NODE_PORT_RADIUS: RADIUS, NODE_VALUE_FONT_SIZE: FONT_SIZE } = DIMENSIONS

const OFFSET = PADDING * 2
/** Keeps the circle inside the box. */
const INSET = RADIUS + 4

const isEditable = useIsEditable()
const config = computed(() => props.node.nodeConfiguration as MDSliderConfig | undefined)
const domains = computed(() => {
    const { x = { min: 0, max: 1 }, y = { min: 0, max: 1 } } = config.value ?? {}

    return { x: [x.min, x.max] as [number, number], y: [y.min, y.max] as [number, number] }
})

const saved = computed((): Point => {
    const [x = 0, y = 0] = (tryGetSingleValue(props.node.values.input)?.value ?? '')
        .split(',')
        .map((n) => Number.parseFloat(n) || 0)

    return { x, y }
})

/** Where the point is during a drag. The document only gets the last one. */
const dragged = shallowRef<Point | null>(null)
const point = computed(() => dragged.value ?? saved.value)

const size = computed(() => ({
    width: props.node.dimensions.width - OFFSET * 2,
    height: props.node.dimensions.height - OFFSET * 2,
}))

/** How far the circle can go, measured inside the box. */
const range = computed(() => ({
    x: [INSET, size.value.width - INSET] as [number, number],
    y: [INSET, size.value.height - INSET] as [number, number],
}))

const toPosition = ({ x, y }: Point): Point => ({
    x: getDomainValue(range.value.x, getDomainParameter(domains.value.x, x)),
    y: getDomainValue(range.value.y, getDomainParameter(domains.value.y, y)),
})

const position = computed(() => toPosition(point.value))

let start: Point

const listeners = usePointerDrag({
    start: () => {
        start = toPosition(saved.value)
    },
    move: (dx, dy) => {
        const { x, y } = range.value

        dragged.value = {
            x: getDomainValue(domains.value.x, getDomainParameter(x, clamp(start.x + dx, ...x))),
            y: getDomainValue(domains.value.y, getDomainParameter(y, clamp(start.y + dy, ...y))),
        }
    },
    end: () => {
        const { x, y } = point.value

        store.getState().dispatch.apply((state) => {
            const node = state.document.nodes[props.node.instanceId]

            if (node) {
                const z = tryGetSingleValue(node.values.input)?.value?.split(',')[2]?.trim()

                node.values.input = createSingleValue([x, y, (config.value?.mode === '3D' && z) || 0].join(), 'point')
                expireSolution(state)
            }
        })

        dragged.value = null
    },
    cancel: () => {
        dragged.value = null
    },
})

const lines = computed(() => {
    const { width: w, height: h } = size.value
    const { x, y } = position.value
    const gap = RADIUS + 3

    return {
        cross: `M ${x} 3 V ${y - gap} M ${x} ${y + gap} V ${h - 3} M 3 ${y} H ${x - gap} M ${x + gap} ${y} H ${w - 3}`,
        // Where a line meets the border, the border is interrupted by a small mark.
        gaps: `M ${x} -1 V 3 M ${x} ${h + 1} V ${h - 3} M -1 ${y} H 3 M ${w + 1} ${y} H ${w - 3}`,
        marks: `M ${x} -1 V 1 M ${x} ${h + 1} V ${h - 1} M -1 ${y} H 1 M ${w + 1} ${y} H ${w - 1}`,
    }
})

const label = computed(() => `${point.value.x.toFixed(3)}, ${point.value.y.toFixed(3)}`)

/** The label moves out of the way of the circle. */
const labelY = computed(() =>
    getDomainParameter(domains.value.y, point.value.y) > 0.5 ? INSET / 2 + 6 : size.value.height - INSET
)

const labelElement = useTemplateRef<SVGTextElement>('text')
const labelWidth = shallowRef(0)

const measure = (): void => {
    labelWidth.value = (labelElement.value?.getComputedTextLength() ?? 0) + 4
}

onMounted(measure)
watch(label, measure, { flush: 'post' })

const ui = useNodePenUi('control')
</script>

<template>
    <NodePenNodeBody :node />
    <g :transform="`translate(${OFFSET} ${OFFSET})`">
        <rect :class="ui('box')" :width="size.width" :height="size.height" />
        <path :class="ui('line')" :d="lines.cross" />
        <path :class="ui('gap')" :d="lines.gaps" />
        <path :class="ui('line')" :d="lines.marks" />
        <rect
            :class="ui('value-backdrop')"
            :x="(size.width - labelWidth) / 2"
            :y="labelY - 2 - FONT_SIZE / 2"
            :width="labelWidth"
            :height="FONT_SIZE + 2"
            rx="4"
        />
        <text ref="text" :class="ui('value')" :x="size.width / 2" :y="labelY" :font-size="FONT_SIZE">{{ label }}</text>
        <circle
            :class="ui('grip')"
            :data-clickable="isEditable || undefined"
            :cx="position.x"
            :cy="position.y"
            :r="RADIUS"
            v-on="listeners"
        />
    </g>
    <NodePenPortHandle :node direction="output" />
</template>
