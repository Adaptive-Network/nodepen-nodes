<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { DIMENSIONS, expireSolution, getPanelConfig, isReadOnlyPanel, store } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NodeTemplate, PanelConfig } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { usePress } from '../../composables/usePress'

const props = defineProps<{ node: DocumentNode; template: NodeTemplate }>()

const PADDING = DIMENSIONS.NODE_INTERNAL_PADDING

const isEditable = useIsEditable()
const canType = computed(() => isEditable.value && !isReadOnlyPanel(props.template))
const text = computed(() => getPanelConfig(props.node).textContent ?? '')

/** What the wire into the panel carries. A panel with a wire shows that instead of its own text. */
const source = computed(() => props.node.sources.input?.[0])

const data = useNodesStore((state) => {
    const { nodeInstanceId, portInstanceId } = source.value ?? {}

    if (!nodeInstanceId || !portInstanceId) {
        return undefined
    }

    return (
        state.solution.data?.nodeSolutionData?.[nodeInstanceId]?.portSolutionData?.[portInstanceId]?.dataTree
        ?? state.document.nodes[nodeInstanceId]?.values[portInstanceId]
    )
})

const input = useTemplateRef<HTMLTextAreaElement>('input')
const isTyping = shallowRef(false)

const listeners = usePress(() => {
    if (canType.value) {
        isTyping.value = true
        input.value?.focus()
        input.value?.select()
    }
}, 2)

const onKeydown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
        e.preventDefault()
        input.value?.blur()
    }
}

const save = (): void => {
    const textContent = input.value?.value ?? ''

    if (!isTyping.value) {
        return
    }

    isTyping.value = false

    if (textContent === text.value) {
        return
    }

    store.getState().dispatch.apply((state) => {
        const node = state.document.nodes[props.node.instanceId]

        if (node) {
            node.nodeConfiguration = { ...getPanelConfig(node), textContent } satisfies PanelConfig
            expireSolution(state)
        }
    })
}

/** Every edge and corner reaches 16 inside and outside of the panel. */
const resizeHandles = computed(() => {
    const { width, height } = props.node.dimensions
    const sides = [-1, 0, 1] as const

    const getSpan = (side: -1 | 0 | 1, size: number): [start: number, length: number] =>
        side === 0 ? [16, size - 32] : [(side === 1 ? size : 0) - 16, 32]

    return sides.flatMap((x) =>
        sides.flatMap((y) => {
            const [left, spanX] = getSpan(x, width)
            const [top, spanY] = getSpan(y, height)

            return x || y ? [{ side: [x, y] as const, x: left, y: top, width: spanX, height: spanY }] : []
        })
    )
})

const ui = useNodePenUi('panel')
</script>

<template>
    <NodePenNodeBody :node />
    <foreignObject
        v-if="source"
        :x="PADDING * 2"
        :width="node.dimensions.width - PADDING * 4"
        :height="node.dimensions.height"
    >
        <div :class="ui('data')" data-scrollable>
            <NodePenDataTree v-if="data" :data />
        </div>
    </foreignObject>
    <template v-else>
        <rect
            :class="ui('target')"
            :data-clickable="(canType && !isTyping) || undefined"
            :x="PADDING"
            :y="PADDING"
            :width="node.dimensions.width - PADDING * 2"
            :height="node.dimensions.height - PADDING * 2"
            rx="4"
            v-on="listeners"
        />
        <foreignObject
            :class="ui('text-frame')"
            :data-typing="isTyping || undefined"
            :x="PADDING"
            :y="PADDING"
            :width="node.dimensions.width - PADDING * 2"
            :height="node.dimensions.height - PADDING * 2"
        >
            <textarea
                ref="input"
                :class="ui('text')"
                aria-label="Panel text"
                tabindex="-1"
                :value="text"
                :readonly="!isTyping"
                @keydown.stop="onKeydown"
                @blur="save"
                @pointerdown.stop
            />
        </foreignObject>
    </template>
    <template v-if="isEditable && !isTyping">
        <NodePenResizeHandle v-for="handle in resizeHandles" :key="String(handle.side)" :node v-bind="handle" />
    </template>
    <NodePenPortHandle v-if="'input' in node.inputs" :node direction="input" />
    <NodePenPortHandle :node direction="output" />
</template>
