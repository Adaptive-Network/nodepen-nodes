<script setup lang="ts">
import { shallowRef, useTemplateRef, watch } from 'vue'
import { hsvToRgb, rgbToHex, rgbToHsv } from '@adaptive-network/nodepen-core'
import type { RGB } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import type { Point } from '../../../lib/canvas'

/** Twelve colours in a circle, and a handle to pick what is between them. */
const model = defineModel<RGB>({ required: true })

// The wheel is 192 pixels wide.
const SIZE = 192
const CENTRE = SIZE / 2
const COUNT = 12
const RADIUS = 14
/** Leaves 2 pixels between two swatches. */
const RING = (RADIUS * 2 + 2) / (2 * Math.sin(Math.PI / COUNT))

const toPoint = (hue: number, saturation: number): Point => {
    const angle = (hue * Math.PI) / 180

    return {
        x: CENTRE + saturation * RING * Math.cos(angle),
        y: CENTRE + saturation * RING * Math.sin(angle),
    }
}

const SWATCHES = Array.from({ length: COUNT }, (_, i) => {
    const h = (270 + (360 / COUNT) * i) % 360

    return { ...toPoint(h, 1), rgb: hsvToRgb({ h, s: 1, v: 1 }) }
})

const getPosition = (rgb: RGB): Point => {
    const { h, s } = rgbToHsv(rgb)

    return toPoint(h, s)
}

const handle = shallowRef(getPosition(model.value))
const isDragging = shallowRef(false)
/** The last colour from the wheel itself. Many places on it give almost the same one. */
let own = model.value

watch(model, (rgb) => {
    if (rgb !== own) {
        handle.value = getPosition(rgb)
    }
})

const pick = (point: Point, rgb: RGB): void => {
    handle.value = point
    own = rgb
    model.value = rgb
}

const svg = useTemplateRef<SVGSVGElement>('svg')

const onDrag = (e: PointerEvent): void => {
    const { left, top } = svg.value!.getBoundingClientRect()
    const x = e.clientX - left - CENTRE
    const y = e.clientY - top - CENTRE

    const h = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
    const s = Math.min(1, Math.hypot(x, y) / RING)

    pick(toPoint(h, s), hsvToRgb({ h, s, v: 1 }))
}

const onPointerdown = (e: PointerEvent): void => {
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    isDragging.value = true
    onDrag(e)
}

const ui = useNodePenUi('color')
</script>

<template>
    <!-- The fields below the wheel do the same from the keyboard. -->
    <svg ref="svg" :class="ui('wheel')" :width="SIZE" :height="SIZE" aria-hidden="true">
        <circle
            v-for="{ x, y, rgb } in SWATCHES"
            :key="rgbToHex(rgb)"
            :class="ui('swatch')"
            :cx="x"
            :cy="y"
            :r="RADIUS"
            :fill="rgbToHex(rgb)"
            @click="pick({ x, y }, rgb)"
        />
        <g
            :class="ui('handle')"
            :data-dragging="isDragging || undefined"
            :style="{ transform: `translate(${handle.x}px, ${handle.y}px)` }"
            @pointerdown="onPointerdown"
            @pointermove="isDragging && onDrag($event)"
            @pointerup="isDragging = false"
            @pointercancel="isDragging = false"
        >
            <circle :class="ui('handle-gap')" :r="RADIUS + 2" />
            <circle :class="ui('handle-line')" :r="RADIUS" />
            <circle :class="ui('handle-gap')" :r="RADIUS - 2" />
            <circle :r="RADIUS - 4" :fill="rgbToHex(model)" />
        </g>
    </svg>
</template>
