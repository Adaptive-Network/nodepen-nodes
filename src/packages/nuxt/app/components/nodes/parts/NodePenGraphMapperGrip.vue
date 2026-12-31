<script setup lang="ts">
import { clamp, DIMENSIONS } from '@adaptive-network/nodepen-core'
import type { GraphMapperGrip } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../../composables/useIsEditable'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { usePointerDrag } from '../../../composables/usePointerDrag'

const props = defineProps<{
    /** From 0 to 1, with 0 at the bottom. */
    grip: GraphMapperGrip
    size: { width: number; height: number }
    /** Set for a grip that only goes up and down. */
    fixedX?: number
}>()

const emit = defineEmits<{ move: [grip: GraphMapperGrip]; end: []; cancel: [] }>()

let start: GraphMapperGrip

const listeners = usePointerDrag({
    start: () => {
        start = props.grip
    },
    move: (dx, dy) =>
        emit('move', {
            x: props.fixedX ?? clamp(start.x + dx / props.size.width, 0, 1),
            y: clamp(start.y - dy / props.size.height, 0, 1),
        }),
    end: () => emit('end'),
    cancel: () => emit('cancel'),
})

const isEditable = useIsEditable()
const ui = useNodePenUi('control')
</script>

<template>
    <circle
        :class="ui('grip')"
        :data-clickable="isEditable || undefined"
        :cx="grip.x * size.width"
        :cy="(1 - grip.y) * size.height"
        :r="DIMENSIONS.NODE_PORT_RADIUS"
        v-on="listeners"
    />
</template>
