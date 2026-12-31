<script setup lang="ts">
import { computed, onScopeDispose, toRaw, useTemplateRef, watch } from 'vue'
import { getLanguageDocumentPreferences, initialState, store } from '@nodepen/nodes/core'
import type {
    ClusterEditContext,
    ClusterViewContext,
    Document,
    DocumentPreferences,
    DocumentSolutionData,
    FilePickContext,
    FilePickResult,
    LockedTemplateContext,
    NodeTemplate,
    PortMutationContext,
    ScriptEditorContext,
} from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { useNodesCamera } from '../composables/useNodesCamera'
import { useNodesHotkeys } from '../composables/useNodesHotkeys'
import { useNodesStore } from '../composables/useNodesStore'
import { useRegionSelection } from '../composables/useRegionSelection'

const props = defineProps<{
    document: Document
    templates: NodeTemplate[]
    solution?: DocumentSolutionData | null
    preferences?: Partial<DocumentPreferences>
    editable: boolean
    pickFile?: (parameter: FilePickContext) => Promise<FilePickResult | null>
}>()

const emit = defineEmits<{
    'update:document': [document: Document]
    undo: []
    redo: []
    'port-added': [port: PortMutationContext]
    'port-removed': [port: PortMutationContext]
    'edit-script': [script: ScriptEditorContext]
    'edit-cluster': [cluster: ClusterEditContext]
    'view-cluster': [cluster: ClusterViewContext]
    'select-locked-template': [template: LockedTemplateContext]
}>()

const { apply, loadDocument, loadPreferences, loadSolutionData, loadTemplates } = store.getState().dispatch

// `toRaw` because an app may keep these in a `ref`, and the store should not hold Vue's proxies.
watch(() => toRaw(props.templates), loadTemplates, { immediate: true })
watch(
    () => ({ ...getLanguageDocumentPreferences(props.document.meta?.language), ...props.preferences }),
    loadPreferences,
    { immediate: true }
)
watch(() => toRaw(props.document), loadDocument, { immediate: true })
watch(() => toRaw(props.solution) ?? null, loadSolutionData, { immediate: true })
watch(
    () => props.editable,
    (isEditable) => apply((state) => {
        state.app.flags.isEditable = isEditable
    }),
    { immediate: true }
)

// One edit can save several times, such as a paste. The app hears about it once, with the final result.
let saved: Document | null = null

const save = (document: Document): void => {
    if (!saved) {
        queueMicrotask(() => {
            emit('update:document', saved!)
            saved = null
        })
    }

    saved = document
}

apply((state) => {
    state.callbacks = {
        onSaveDocument: ({ document }) => save(document),
        onPortAdded: ({ document }, port) => {
            save(document)
            emit('port-added', port)
        },
        onPortRemoved: ({ document }, port) => {
            save(document)
            emit('port-removed', port)
        },
        onUndo: () => emit('undo'),
        onRedo: () => emit('redo'),
        onOpenScriptEditor: (_, script) => emit('edit-script', script),
        onEditCluster: (_, cluster) => emit('edit-cluster', cluster),
        onViewCluster: (_, cluster) => emit('view-cluster', cluster),
        onSelectLockedTemplate: (_, template) => emit('select-locked-template', template),
    }
})

watch(
    () => props.pickFile,
    (pickFile) => apply((state) => {
        state.callbacks.onPickFile = pickFile && ((_, parameter) => pickFile(parameter))
    }),
    { immediate: true }
)

onScopeDispose(() => store.setState(initialState))

const ui = useNodePenUi('editor')
const regionUi = useNodePenUi('region')

const { svgProps, svgStyle, listeners } = useNodesCamera(useTemplateRef<HTMLDivElement>('root'))
const { onPointerdown, onPointermove, onPointerup, onPointercancel } = useRegionSelection()
useNodesHotkeys()

const nodeIds = useNodesStore((state) => state.registry.documentNodeIds)
const groups = useNodesStore((state) => state.document.groups)
const clusters = useNodesStore((state) => state.document.clusters)
const region = useNodesStore((state) => state.registry.selection.region)

const regionBox = computed(() => {
    if (!region.value.isActive) {
        return null
    }

    const { from, to } = region.value

    return {
        x: Math.min(from.x, to.x),
        y: Math.min(from.y, to.y),
        width: Math.abs(to.x - from.x),
        height: Math.abs(to.y - from.y),
        rx: 6,
        // Drawn from right to left, a region also selects the nodes that it only touches.
        'data-mode': from.x < to.x ? 'contains' : 'intersects',
    }
})
</script>

<template>
    <div
        ref="root"
        :class="ui()"
        v-on="listeners"
        @pointerdown="onPointerdown"
        @pointermove="onPointermove"
        @pointerup="onPointerup"
        @pointercancel="onPointercancel"
    >
        <svg :class="ui('canvas')" v-bind="svgProps" :style="svgStyle">
            <NodePenGrid />
            <g>
                <NodePenGroup v-for="(_, id) in groups" :id="String(id)" :key="id" />
            </g>
            <g>
                <NodePenClusterLabel v-for="(cluster, id) in clusters" :key="id" :cluster />
            </g>
            <rect v-if="regionBox" :class="regionUi('fill')" v-bind="regionBox" />
            <g>
                <NodePenNodeWires v-for="id in nodeIds" :id :key="id" />
            </g>
            <g>
                <NodePenNode v-for="id in nodeIds" :id :key="id" />
            </g>
            <NodePenLiveWires />
            <rect v-if="regionBox" :class="regionUi('border')" v-bind="regionBox" vector-effect="non-scaling-stroke" />
        </svg>
    </div>
</template>
