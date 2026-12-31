<script setup lang="ts">
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { useNodeResize } from '../../../composables/useNodeResize'

/** The area on an edge or corner of a node that resizes it. It is invisible, unless you put something in the slot. */
const props = defineProps<{
    node: DocumentNode
    /** `[1, 0]` is the right edge, `[-1, -1]` the top left corner. */
    side: readonly [x: -1 | 0 | 1, y: -1 | 0 | 1]
    x: number
    y: number
    width: number
    height: number
    minWidth?: number
    maxWidth?: number
}>()

const listeners = useNodeResize(() => props.node, props.side, { minWidth: props.minWidth, maxWidth: props.maxWidth })

const [x, y] = props.side
const cursor = `${{ '-1': 'n', 0: '', 1: 's' }[y]}${{ '-1': 'w', 0: '', 1: 'e' }[x]}-resize`

const ui = useNodePenUi('node')
</script>

<template>
    <g :class="ui('resize')" :style="{ cursor }" v-on="listeners">
        <slot />
        <rect :x="props.x" :y="props.y" :width :height fill="none" pointer-events="all" />
    </g>
</template>
