<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeSolutionData } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { useNodesStore } from '../../../composables/useNodesStore'

/** The bubble above a node that failed or has a warning. Rest the pointer on it to read the message. */
const props = defineProps<{ node: DocumentNode }>()

type Messages = NodeSolutionData['nodeRuntimeData']['messages']

const SIZE = DIMENSIONS.NODE_RUNTIME_MESSAGE_BUBBLE_SIZE
const NONE: Messages = []

let previous = NONE

const messages = useNodesStore(({ solution }) => {
    // Keeps the last messages until the new solution is in, so that the bubble does not flicker.
    if (!solution.flags.isExpired) {
        previous = solution.data?.nodeSolutionData?.[props.node.instanceId]?.nodeRuntimeData.messages ?? NONE
    }

    return previous
})

const text = computed(() => messages.value.map(({ message }) => message).join('\n'))

const ui = useNodePenUi('message')
</script>

<template>
    <g :transform="`translate(${node.anchors.labelDeltaX.dx} -9)`">
        <Transition name="np-message">
            <g v-if="messages[0]" :class="ui()" :data-level="messages[0].level">
                <title>{{ text }}</title>
                <rect
                    :class="ui('bubble')"
                    :x="-SIZE / 4"
                    :y="-SIZE / 2"
                    :width="SIZE / 2"
                    :height="SIZE / 2"
                    rx="2"
                    :transform="`rotate(45 0 ${-SIZE / 4})`"
                />
                <rect :class="ui('bubble')" :x="-SIZE / 2" :y="-6 - SIZE" :width="SIZE" :height="SIZE" rx="6" />
                <path
                    :class="ui('icon')"
                    transform="translate(-12 -35)"
                    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                />
            </g>
        </Transition>
    </g>
</template>
