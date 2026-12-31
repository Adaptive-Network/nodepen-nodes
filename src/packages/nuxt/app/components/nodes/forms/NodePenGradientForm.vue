<script setup lang="ts">
import { computed, shallowRef, useId, useTemplateRef } from 'vue'
import { clamp, DIMENSIONS, getGradientColorAtPosition, hexToRgb, rgbToHex } from '@adaptive-network/nodepen-core'
import type { DocumentNode, GradientConfig, GradientGrip } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { editNode } from '../../../lib/edit'
import { ICONS } from '../../../lib/icons'

const props = defineProps<{ node: DocumentNode }>()
const emit = defineEmits<{ close: [] }>()

const RADIUS = DIMENSIONS.NODE_PORT_RADIUS * 1.25

/** In the order they were added, so that a grip keeps its index while you drag it past another. */
const grips = shallowRef<GradientGrip[]>((props.node.nodeConfiguration as GradientConfig).grips ?? [])
const selected = shallowRef<number | null>(null)

const stops = computed(() =>
    [...grips.value]
        .sort((a, b) => a.position - b.position)
        .flatMap(({ position, colorLeft, colorRight }) =>
            [colorLeft, colorRight].map((color) => ({ offset: position, color: rgbToHex(color) }))
        )
)

const update = (index: number, change: Partial<GradientGrip>): void => {
    grips.value = grips.value.map((grip, i) => (i === index ? { ...grip, ...change } : grip))
}

const remove = (): void => {
    grips.value = grips.value.filter((_, i) => i !== selected.value)
    selected.value = null
}

const rail = useTemplateRef<HTMLDivElement>('rail')

/** Where a new grip would go, from 0 to 1, or null when there is one already. */
const getFreePosition = (e: MouseEvent): number | null => {
    const { left, width } = rail.value!.getBoundingClientRect()
    const position = clamp((e.clientX - left) / width, 0, 1)

    return grips.value.some((grip) => Math.abs(grip.position - position) * width <= RADIUS) ? null : position
}

const hovered = shallowRef<number | null>(null)

const add = (e: MouseEvent): void => {
    const position = getFreePosition(e)

    if (position === null) {
        return
    }

    const color = getGradientColorAtPosition(grips.value, position)

    grips.value = [...grips.value, { position, colorLeft: color, colorRight: { ...color } }]
    selected.value = grips.value.length - 1
    hovered.value = null
}

let drag: { index: number; pointerId: number; x: number; from: number } | null = null

const onPointerdown = (e: PointerEvent, index: number): void => {
    if (e.button !== 0) {
        return
    }

    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    selected.value = index
    hovered.value = null
    drag = { index, pointerId: e.pointerId, x: e.clientX, from: grips.value[index]!.position }
}

const onPointermove = (e: PointerEvent): void => {
    if (e.pointerId === drag?.pointerId) {
        const { width } = rail.value!.getBoundingClientRect()

        update(drag.index, { position: clamp(drag.from + (e.clientX - drag.x) / width, 0, 1) })
    }
}

const onPointercancel = (): void => {
    if (drag) {
        update(drag.index, { position: drag.from })
        drag = null
    }
}

const onArrow = (index: number, delta: number): void => {
    selected.value = index
    update(index, { position: clamp(grips.value[index]!.position + delta, 0, 1) })
}

const SIDES = [
    { key: 'colorLeft', label: 'Color on the left' },
    { key: 'colorRight', label: 'Color on the right' },
] as const

/** What is typed, until the field loses focus. */
const typed = shallowRef<{ side: string; text: string } | null>(null)

const colors = computed(() =>
    SIDES.map(({ key, label }) => {
        const grip = selected.value === null ? undefined : grips.value[selected.value]
        const hex = grip && rgbToHex(grip[key])
        const text = typed.value?.side === key ? typed.value.text : hex?.slice(1) ?? ''

        return { key, label, hex, text, isWrong: !!hex && !hexToRgb(text) }
    })
)

const setColor = (side: (typeof SIDES)[number]['key'], value: string): void => {
    const text = value.trim().replace(/^#/, '').slice(0, 6)
    const color = hexToRgb(text)

    typed.value = { side, text }

    if (color && selected.value !== null) {
        update(selected.value, { [side]: color })
    }
}

const save = (): void => {
    editNode(props.node.instanceId, ({ nodeConfiguration }) => {
        ;(nodeConfiguration as GradientConfig).grips = [...grips.value].sort((a, b) => a.position - b.position)
    })
    emit('close')
}

const getStyle = (position: number) => ({
    left: `${position * 100}%`,
    width: `${RADIUS * 2}px`,
    height: `${RADIUS * 2}px`,
    marginLeft: `${-RADIUS}px`,
})

const gradientId = useId()
const ui = useNodePenUi('gradient')
const dialogUi = useNodePenUi('dialog')
const fieldUi = useNodePenUi('field')
</script>

<template>
    <NodePenDialog label="Gradient" :width="450" @submit="save" @close="$emit('close')">
        <div :class="ui('preview')">
            <svg width="100%" height="100%" aria-hidden="true">
                <linearGradient :id="gradientId">
                    <stop v-for="({ offset, color }, i) in stops" :key="i" :offset :stop-color="color" />
                </linearGradient>
                <rect v-if="stops.length > 0" width="100%" height="100%" :fill="`url(#${gradientId})`" />
            </svg>
            <div
                ref="rail"
                :class="ui('rail')"
                :style="{ height: `${RADIUS * 2}px` }"
                :data-clickable="hovered !== null || undefined"
                @pointermove="hovered = drag ? null : getFreePosition($event)"
                @pointerleave="hovered = null"
                @click.self="add"
            >
                <span v-if="hovered !== null" :class="ui('add')" :style="getStyle(hovered)">
                    <NodePenIcon :path="ICONS.plus" :size="8" />
                </span>
                <button
                    v-for="(grip, i) in grips"
                    :key="i"
                    :class="ui('grip')"
                    :style="getStyle(grip.position)"
                    :data-selected="i === selected || undefined"
                    type="button"
                    role="slider"
                    :aria-label="`Color ${i + 1}`"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    :aria-valuenow="Math.round(grip.position * 100)"
                    @pointerdown="onPointerdown($event, i)"
                    @pointermove="onPointermove"
                    @pointerup="drag = null"
                    @pointercancel="onPointercancel"
                    @keydown.left.prevent="onArrow(i, -0.01)"
                    @keydown.right.prevent="onArrow(i, 0.01)"
                    @focus="selected = i"
                />
            </div>
        </div>
        <template #footer>
            <template v-for="{ key, label, hex, text, isWrong } in colors" :key>
                <span :class="ui('color')" :data-disabled="!hex || undefined">
                    <span aria-hidden="true">#</span>
                    <NodePenField
                        :class="fieldUi('hex')"
                        :model-value="text"
                        :disabled="!hex"
                        :aria-label="label"
                        :aria-invalid="isWrong || undefined"
                        @update:model-value="setColor(key, $event)"
                        @blur="typed = null"
                    />
                </span>
                <span :class="ui('swatch')" :style="{ background: hex }" />
            </template>
            <button
                :class="dialogUi('button')"
                type="button"
                :disabled="selected === null"
                aria-label="Delete color"
                title="Delete color"
                @click="remove"
            >
                <NodePenIcon :path="ICONS.trash" />
            </button>
        </template>
    </NodePenDialog>
</template>
