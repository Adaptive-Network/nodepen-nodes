<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, store } from '@adaptive-network/nodepen-core'
import type { DocumentNode } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { useNodesStore } from '../../../composables/useNodesStore'

/** The small + or - next to a port that adds or removes one. */
const props = defineProps<{
    node: DocumentNode
    portId: string
    direction: 'input' | 'output'
    operation: 'add' | 'remove'
    /** Adds a port after this one, instead of before it. */
    after?: boolean
    /** How wide the part between the inputs and the outputs is. */
    contentWidth: number
}>()

const { NODE_INTERNAL_PADDING: PADDING, NODE_PORT_CHIP_SIZE: SIZE, NODE_PORT_HEIGHT: PORT_HEIGHT } = DIMENSIONS

const index = computed(() => (props.node[`${props.direction}s`][props.portId] ?? -1) + (props.after ? 1 : 0))

/** Which ports can change depends on the component, so the solution says so. */
const isAllowed = useNodesStore(({ solution }) => {
    const ports = solution.data?.nodeSolutionData?.[props.node.instanceId]?.nodeDynamicData?.ports?.[props.direction]

    return !!ports?.[props.operation === 'add' ? 'canAdd' : 'canRemove'][index.value]
})

const position = computed(() => {
    const { anchors } = props.node
    const offset = props.contentWidth / 2 + PADDING
    const middle = (anchors[props.portId]?.dy ?? 0) - SIZE / 2
    const gap = props.operation === 'add' ? (props.after ? PORT_HEIGHT / 2 : -PORT_HEIGHT / 2) : 0

    return {
        x: anchors.labelDeltaX.dx + (props.direction === 'input' ? -offset - SIZE : offset),
        y: middle + gap,
    }
})

const onClick = (): void => {
    const { addParameter, removeParameter } = store.getState().dispatch
    const change = props.operation === 'add' ? addParameter : removeParameter

    change(props.node.instanceId, props.direction, index.value)
}

const ui = useNodePenUi('port')
</script>

<template>
    <g
        v-if="isAllowed"
        :class="ui('chip')"
        :data-operation="operation"
        :transform="`translate(${position.x} ${position.y})`"
        @pointerdown.stop
        @click.stop="onClick"
    >
        <rect :class="ui('chip-box')" :width="SIZE" :height="SIZE" rx="1" />
        <path
            :class="ui('chip-icon')"
            :d="`M 2 ${SIZE / 2} H ${SIZE - 2}` + (operation === 'add' ? `M ${SIZE / 2} 2 V ${SIZE - 2}` : '')"
        />
    </g>
</template>
