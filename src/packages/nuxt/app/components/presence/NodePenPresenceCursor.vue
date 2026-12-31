<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import type { DocumentPresence } from '@adaptive-network/nodepen-core'
import { useInterpolatedPoint } from '../../composables/useInterpolatedPoint'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'

/** Someone else's pointer. An agent's also sparkles, and can say something. */
const props = defineProps<{ id: string; session: DocumentPresence['sessions'][string] }>()

const POINTER
    = 'M1.954 1.303 14.783 5.356Q15.736 5.658 14.812 6.039L9.37 8.285C8.878 8.488 8.487 8.879 8.284 9.371'
    + 'L6.039 14.812Q5.657 15.737 5.356 14.783L1.302 1.955Q1.001 1.001 1.954 1.303Z'

const MESSAGE_MS = 5000

const latest = useNodesStore(({ presence }) => presence.cursors[props.id])
const position = useInterpolatedPoint(() => latest.value)
const zoom = useNodesStore(({ camera }) => camera.zoom)

const isAgent = computed(() => props.session.kind === 'agent')

const message = shallowRef<string>()

watch(
    () => props.session.chirp,
    (chirp, _, onCleanup) => {
        message.value = chirp

        const timeout = setTimeout(() => {
            message.value = undefined
        }, MESSAGE_MS)
        onCleanup(() => clearTimeout(timeout))
    },
    { immediate: true }
)

const text = useTemplateRef<SVGTextElement>('text')
const textWidth = shallowRef(0)

const measure = (): void => {
    textWidth.value = text.value?.getComputedTextLength() ?? 0
}

onMounted(measure)
watch([message, text], measure, { flush: 'post' })

const ui = useNodePenUi('presence')
</script>

<template>
    <!-- It stays the same size at every zoom. -->
    <g v-if="position" :transform="`translate(${position.x} ${position.y}) scale(${1 / zoom})`">
        <template v-if="isAgent">
            <NodePenPresenceSparkles :is-busy="session.status === 'working'" />
            <path :class="ui('halo')" :d="POINTER" transform="scale(1.41)" vector-effect="non-scaling-stroke" />
            <g v-if="message" transform="translate(24 -12)">
                <rect :class="ui('message')" :width="textWidth + 16" height="24" rx="12" />
                <text ref="text" :class="ui('text')" x="8" y="12">{{ message }}</text>
            </g>
        </template>
        <path :class="ui('cursor')" :d="POINTER" transform="scale(1.41)" vector-effect="non-scaling-stroke" />
    </g>
</template>
