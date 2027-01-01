<script setup lang="ts">
import { computed } from 'vue'
import type { CSSProperties } from 'vue'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodeReference } from '../../composables/useNodeReference'
import type { NodeReference } from '../../composables/useNodeReference'

export type NodeAnchorPlacement =
    | 'top-left' | 'top' | 'top-right'
    | 'left' | 'center' | 'right'
    | 'bottom-left' | 'bottom' | 'bottom-right'
    /** As large as the node. */
    | 'cover'

/**
 * Keeps its content at a node or a port, for the `overlay` slot of the editor. The content stays the same size at
 * every zoom, and is gone while there is no such node.
 */
const props = withDefaults(
    defineProps<{
        nodeId: string
        portId?: string
        /** The point of the node that the middle of the content is on. */
        placement?: NodeAnchorPlacement
    }>(),
    { portId: undefined, placement: 'top-right' }
)

defineSlots<{ default?: (reference: NodeReference) => unknown }>()

const reference = useNodeReference(() => props)

const style = computed((): CSSProperties => {
    const { x, y, width, height } = reference.value!.screen
    const { placement } = props

    if (placement === 'cover') {
        return { transform: `translate(${x}px, ${y}px)`, width: `${width}px`, height: `${height}px` }
    }

    const left = x + (placement.endsWith('left') ? 0 : placement.endsWith('right') ? width : width / 2)
    const top = y + (placement.startsWith('top') ? 0 : placement.startsWith('bottom') ? height : height / 2)

    return { transform: `translate(${left}px, ${top}px) translate(-50%, -50%)` }
})

const ui = useNodePenUi('overlay')
</script>

<template>
    <div v-if="reference" :class="ui('anchor')" :data-anchor-node-id="nodeId" :data-placement="placement" :style>
        <slot v-bind="reference" />
    </div>
</template>
