<script setup lang="ts">
import { computed, watch } from 'vue'
import { store } from '@nodepen/nodes/core'
import type { Document, NodeTemplate } from '@nodepen/nodes/core'
import { useNodesStore } from '../composables/useNodesStore'

const props = defineProps<{
    document: Document
    templates: NodeTemplate[]
}>()

const { loadDocument, loadTemplates } = store.getState().dispatch

watch(() => props.templates, loadTemplates, { immediate: true })
watch(() => props.document, loadDocument, { immediate: true })

const nodes = useNodesStore((state) => state.document.nodes)
const nodeIds = computed(() => Object.keys(nodes.value))

// Fits the whole document in view. Pan and zoom replace this in the next phase.
const PADDING = 80

const viewBox = computed(() => {
    const boxes = Object.values(nodes.value).map(({ position: { x, y }, dimensions: { width, height } }) => ({
        left: x, top: y, right: x + width, bottom: y + height,
    }))

    if (boxes.length === 0) {
        return '0 0 100 100'
    }

    const left = Math.min(...boxes.map((box) => box.left)) - PADDING
    const top = Math.min(...boxes.map((box) => box.top)) - PADDING
    const right = Math.max(...boxes.map((box) => box.right)) + PADDING
    const bottom = Math.max(...boxes.map((box) => box.bottom)) + PADDING

    return `${left} ${top} ${right - left} ${bottom - top}`
})
</script>

<template>
    <svg class="np-editor" :viewBox>
        <NodePenNode v-for="id in nodeIds" :id :key="id" />
    </svg>
</template>
