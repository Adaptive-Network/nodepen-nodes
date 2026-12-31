<script setup lang="ts">
import { DIMENSIONS } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { useNodePort } from '../composables/useNodePort'

/** A port without a label, for the node types that have one input or output. */
const props = defineProps<{ nodeId: string; portId: 'input' | 'output'; dx: number; dy: number }>()

const listeners = useNodePort(() => ({
    nodeInstanceId: props.nodeId,
    portInstanceId: props.portId,
    direction: props.portId,
}))

const ui = useNodePenUi('port')
</script>

<template>
    <circle
        :class="ui('handle')"
        :data-port-id="portId"
        :data-direction="portId"
        :cx="dx"
        :cy="dy"
        :r="DIMENSIONS.NODE_PORT_RADIUS"
        v-on="listeners"
    />
</template>
