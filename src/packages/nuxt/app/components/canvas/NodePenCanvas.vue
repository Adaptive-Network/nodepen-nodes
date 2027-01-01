<script setup lang="ts">
import { computed, onScopeDispose, toRaw, useTemplateRef, watch } from 'vue'
import { getLanguageDocumentPreferences, initialState, store, syncPresence } from '@adaptive-network/nodepen-core'
import type {
    AddNodeContext,
    ClusterEditContext,
    ClusterViewContext,
    Document,
    DocumentAttachments,
    DocumentPreferences,
    DocumentPresence,
    DocumentSolutionData,
    FilePickContext,
    FilePickResult,
    LockedTemplateContext,
    NodeHighlight,
    NodeTemplate,
    PortMutationContext,
    ScriptEditorContext,
} from '@adaptive-network/nodepen-core'
import { useActivity } from '../../composables/useActivity'
import type { NodePenActivity } from '../../composables/useActivity'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesCamera } from '../../composables/useNodesCamera'
import { useNodesHotkeys } from '../../composables/useNodesHotkeys'
import { useNodesStore } from '../../composables/useNodesStore'
import { useRegionSelection } from '../../composables/useRegionSelection'
import { provideRemoteDrags } from '../../composables/useRemoteDrags'
import { getRegionBox } from '../../lib/regionBox'

const props = defineProps<{
    document: Document
    templates: NodeTemplate[]
    solution?: DocumentSolutionData | null
    attachments?: DocumentAttachments
    presence?: Partial<DocumentPresence>
    preferences?: Partial<DocumentPreferences>
    highlights?: readonly NodeHighlight[]
    editable: boolean
    controlsEditable?: boolean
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
    'attach-models': []
    'node-added': [node: AddNodeContext]
    'activity': [activity: NodePenActivity]
}>()

defineSlots<{ overlay?: () => unknown }>()

/** Copies out of any proxies, which the store should not hold. */
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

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
    () => toRaw(props.attachments) ?? {},
    (attachments) => apply((state) => {
        state.attachments = attachments
    }),
    { immediate: true }
)
// Deep, because an app may well change one cursor in a reactive object.
watch(() => props.presence, (presence) => apply((state) => syncPresence(state, presence && clone(presence))), {
    immediate: true,
    deep: true,
})
watch(
    () => [props.editable, props.controlsEditable ?? props.editable] as const,
    ([isEditable, isControlsEditable]) => apply((state) => {
        state.app.flags.isEditable = isEditable
        state.app.flags.isControlsEditable = isControlsEditable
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
        onAddNode: (_, node) => emit('node-added', node),
        onUndo: () => emit('undo'),
        onRedo: () => emit('redo'),
        onOpenScriptEditor: (_, script) => emit('edit-script', script),
        onEditCluster: (_, cluster) => emit('edit-cluster', cluster),
        onViewCluster: (_, cluster) => emit('view-cluster', cluster),
        onAttachModels: () => emit('attach-models'),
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
const overlayUi = useNodePenUi('overlay')

const root = useTemplateRef<HTMLDivElement>('root')
const { svgProps, svgStyle, listeners } = useNodesCamera(root)
const { onPointerdown, onPointermove, onPointerup, onPointercancel } = useRegionSelection()
useNodesHotkeys()
provideRemoteDrags()
useActivity(root, (activity) => emit('activity', activity))

const nodeIds = useNodesStore((state) => state.registry.documentNodeIds)
const groups = useNodesStore((state) => state.document.groups)
const clusters = useNodesStore((state) => state.document.clusters)
const region = useNodesStore((state) => state.registry.selection.region)

const regionBox = computed(() => (region.value.isActive ? getRegionBox(region.value) : null))
</script>

<template>
    <div
        ref="root"
        :class="ui('viewport')"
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
            <NodePenPresence layer="below" />
            <rect v-if="regionBox" :class="regionUi('fill')" v-bind="regionBox" />
            <g>
                <NodePenNodeWires v-for="id in nodeIds" :id :key="id" />
            </g>
            <g v-if="highlights?.length">
                <NodePenHighlight v-for="(highlight, i) in highlights" :key="i" :highlight />
            </g>
            <g>
                <NodePenNode v-for="id in nodeIds" :id :key="id" />
            </g>
            <NodePenLiveWires />
            <rect v-if="regionBox" :class="regionUi('border')" v-bind="regionBox" vector-effect="non-scaling-stroke" />
            <NodePenPresence layer="above" />
        </svg>
    </div>
    <!-- Beside the canvas and not in it, so that the canvas doesn't pan or select when you use what is here. -->
    <div v-if="$slots.overlay" :class="overlayUi()"><slot name="overlay" /></div>
</template>
