<script setup lang="ts">
import type { DocumentControl, NodesAppState } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { ICONS } from '../../lib/icons'

/** The inputs and outputs that you added from the menu of a node. */
defineProps<{ runnable: boolean }>()
defineEmits<{ run: [] }>()

const getControls = ({ document }: NodesAppState, kind: 'input' | 'output'): DocumentControl[] =>
    Object.values(document.controls?.[kind] ?? {})
        .filter(({ ref }) => document.nodes[ref.nodeInstanceId])
        .sort((a, b) => a.order - b.order)

const isSame = (a: DocumentControl[], b: DocumentControl[]): boolean =>
    a.length === b.length && a.every((control, i) => control === b[i])

const inputs = useNodesStore((state) => getControls(state, 'input'), isSame)
const outputs = useNodesStore((state) => getControls(state, 'output'), isSame)

const ui = useNodePenUi('sidebar')
</script>

<template>
    <p v-if="inputs.length + outputs.length === 0" :class="ui('empty')">
        No controls yet. Right-click a parameter or a slider to add it.
    </p>
    <template v-else>
        <template v-for="[kind, controls] in ([['input', inputs], ['output', outputs]] as const)" :key="kind">
            <hr v-if="kind === 'output' && inputs.length > 0 && outputs.length > 0" :class="ui('divider')">
            <NodePenControl
                v-for="{ ref: { nodeInstanceId, portInstanceId } } in controls"
                :key="`${nodeInstanceId},${portInstanceId}`"
                :kind
                :node-id="nodeInstanceId"
                :port-id="portInstanceId"
            />
        </template>
        <button v-if="runnable" :class="ui('run')" type="button" @click="$emit('run')">
            <NodePenIcon :path="ICONS.play" />
            Launch script
        </button>
    </template>
</template>
