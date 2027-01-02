<script setup lang="ts">
import { computed, getCurrentInstance } from 'vue'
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
import type { NodePenActivity } from '../composables/useActivity'
import { useNodePenUi } from '../composables/useNodePenUi'
import { provideNodesPopup } from '../composables/useNodesPopup'
import type { NodePenPanelName } from './panels/NodePenPanels.vue'

// The editor also renders its menus, so classes from the app go on the frame around the canvas.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
    defineProps<{
        document: Document
        templates: NodeTemplate[]
        solution?: DocumentSolutionData | null
        /** Files that belong to the document, such as the models under `reference_model`: a url per name. */
        attachments?: DocumentAttachments
        /** What other people are doing. Send them your own user's `activity`. */
        presence?: Partial<DocumentPresence>
        preferences?: Partial<DocumentPreferences>
        /** Nodes, ports and wires to point out. This changes neither the document nor the selection. */
        highlights?: readonly NodeHighlight[]
        /** Turn off to only select, pan and zoom. */
        editable?: boolean
        /** Whether people can change the values in the script controls. Without it, this follows `editable`. */
        controlsEditable?: boolean
        /** What floats over the canvas. An empty list leaves only the canvas. */
        panels?: readonly NodePenPanelName[]
        /** Turn off to leave out the 3D view, and never load three.js. */
        modelView?: boolean
        /** Lets the user choose a file for a File Path parameter. Without it, the menu doesn't offer that. */
        pickFile?: (parameter: FilePickContext) => Promise<FilePickResult | null>
    }>(),
    {
        editable: true,
        controlsEditable: undefined,
        modelView: true,
        panels: () => ['info', 'controls', 'library', 'people'],
    }
)

defineEmits<{
    /** The document after an edit. Use `v-model:document` to keep it. */
    'update:document': [document: Document]
    /** The user asked to undo or redo. The app holds the history, so it answers by changing `document`. */
    undo: []
    redo: []
    /** The user added or removed a port. A new port has no name yet: your compute server knows what to call it. */
    'port-added': [port: PortMutationContext]
    'port-removed': [port: PortMutationContext]
    /** The user added a component out of the library or the search box. This comes before its `update:document`. */
    'node-added': [node: AddNodeContext]
    /** The user asked for something that only your app can show. */
    'edit-script': [script: ScriptEditorContext]
    'edit-cluster': [cluster: ClusterEditContext]
    'view-cluster': [cluster: ClusterViewContext]
    'select-locked-template': [template: LockedTemplateContext]
    'attach-models': []
    /** The user pressed "Launch script" in the script controls. The button is only there if you listen to this. */
    run: []
    /** What the user is doing, at most once per frame. Send it to other people, who pass it in as `presence`. */
    activity: [activity: NodePenActivity]
}>()

defineSlots<{
    /** Your own panels, below the ones on the left. Use `<NodePenSidePanel>` to make them look the same. */
    panels?: () => unknown
    /**
     * Your own components over the canvas, as many as you like. Only they react to the pointer, and not the space
     * between them. Use `<NodePenNodeAnchor>` to keep something at a node.
     */
    overlay?: () => unknown
}>()

provideNodesPopup()

const instance = getCurrentInstance()
const isRunnable = !!instance?.vnode.props?.onRun

const canvasProps = computed(() => {
    const { panels: _, modelView: __, ...rest } = props

    return rest
})

const ui = useNodePenUi('editor')
</script>

<template>
    <!-- The store is one instance per page load, so on a server every request would share it. -->
    <ClientOnly>
        <div :class="ui()" v-bind="$attrs">
            <NodePenCanvas
                v-bind="canvasProps"
                @update:document="$emit('update:document', $event)"
                @undo="$emit('undo')"
                @redo="$emit('redo')"
                @port-added="$emit('port-added', $event)"
                @port-removed="$emit('port-removed', $event)"
                @node-added="$emit('node-added', $event)"
                @edit-script="$emit('edit-script', $event)"
                @edit-cluster="$emit('edit-cluster', $event)"
                @view-cluster="$emit('view-cluster', $event)"
                @select-locked-template="$emit('select-locked-template', $event)"
                @attach-models="$emit('attach-models')"
                @activity="$emit('activity', $event)"
            >
                <template v-if="$slots.overlay" #overlay><slot name="overlay" /></template>
            </NodePenCanvas>
            <NodePenModelView v-if="modelView" />
            <NodePenPanels :panels :runnable="isRunnable" @run="$emit('run')"><slot name="panels" /></NodePenPanels>
        </div>
        <!-- Beside the canvas and not in it, so that the canvas doesn't pan or select when you use them. -->
        <NodePenPopups />
    </ClientOnly>
</template>
