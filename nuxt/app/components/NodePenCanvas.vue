<script setup lang="ts">
import { onScopeDispose, useTemplateRef, watch } from 'vue'
import { getLanguageDocumentPreferences, initialState, store } from '@nodepen/nodes/core'
import type { Document, DocumentPreferences, DocumentSolutionData, NodeTemplate } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { useNodesCamera } from '../composables/useNodesCamera'
import { useNodesStore } from '../composables/useNodesStore'

const props = defineProps<{
    document: Document
    templates: NodeTemplate[]
    solution?: DocumentSolutionData | null
    preferences?: Partial<DocumentPreferences>
}>()

const { loadDocument, loadPreferences, loadSolutionData, loadTemplates } = store.getState().dispatch

watch(() => props.templates, loadTemplates, { immediate: true })
watch(
    () => ({ ...getLanguageDocumentPreferences(props.document.meta?.language), ...props.preferences }),
    loadPreferences,
    { immediate: true }
)
watch(() => props.document, loadDocument, { immediate: true })
watch(() => props.solution ?? null, loadSolutionData, { immediate: true })

onScopeDispose(() => store.setState(initialState))

const ui = useNodePenUi('editor')

const { svgProps, svgStyle, listeners } = useNodesCamera(useTemplateRef<HTMLElement>('root'))

const nodeIds = useNodesStore((state) => state.registry.documentNodeIds)
</script>

<template>
    <div ref="root" :class="ui()" v-on="listeners">
        <svg :class="ui('canvas')" v-bind="svgProps" :style="svgStyle">
            <NodePenGrid />
            <g>
                <NodePenNodeWires v-for="id in nodeIds" :id :key="id" />
            </g>
            <g>
                <NodePenNode v-for="id in nodeIds" :id :key="id" />
            </g>
        </svg>
    </div>
</template>
