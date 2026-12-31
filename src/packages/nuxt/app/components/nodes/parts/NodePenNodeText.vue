<script setup lang="ts">
import { useId } from 'vue'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { vFitText } from '../../../lib/fitText'

/** One line of text that fits in `width`. What is still too long is cut off there. */
withDefaults(
    defineProps<{ x: number; y: number; width: number; fontSize: number; align?: 'start' | 'middle'; centred?: boolean }>(),
    { align: 'start' }
)

const id = useId()
const ui = useNodePenUi('node')
</script>

<template>
    <path :id :d="`M ${x} ${y} h ${Math.max(width, 0)}`" fill="none" />
    <text v-fit-text="width" :class="ui('text')" :font-size="fontSize" :dominant-baseline="centred ? 'middle' : undefined">
        <textPath :href="`#${id}`" :startOffset="align === 'middle' ? '50%' : '0%'" :text-anchor="align"><slot /></textPath>
    </text>
</template>
