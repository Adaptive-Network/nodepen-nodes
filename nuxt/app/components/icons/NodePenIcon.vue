<script setup lang="ts">
import { useNodePenUi } from '../../composables/useNodePenUi'

/** A drawing from `lib/icons.ts`. */
withDefaults(defineProps<{ path: string; size?: number }>(), { size: 16 })

const ui = useNodePenUi('icon')
</script>

<template>
    <svg :class="ui()" viewBox="0 0 24 24" :width="size" :height="size" aria-hidden="true">
        <path :d="path" vector-effect="non-scaling-stroke" />
    </svg>
</template>
