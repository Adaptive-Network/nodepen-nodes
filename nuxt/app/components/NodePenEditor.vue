<script setup lang="ts">
import type {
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
    NodeTemplate,
    PortMutationContext,
    ScriptEditorContext,
} from '@nodepen/nodes/core'
import type { NodePenActivity } from '../composables/useActivity'
import { useNodePenUi } from '../composables/useNodePenUi'
import { provideNodesPopup } from '../composables/useNodesPopup'

// The editor also renders its menus, so classes from the app go on the frame around the canvas.
defineOptions({ inheritAttrs: false })

withDefaults(
    defineProps<{
        document: Document
        templates: NodeTemplate[]
        solution?: DocumentSolutionData | null
        /** Files that belong to the document, such as the models under `reference_model`: a url per name. */
        attachments?: DocumentAttachments
        /** What other people are doing. Send them your own user's `activity`. */
        presence?: Partial<DocumentPresence>
        preferences?: Partial<DocumentPreferences>
        /** Turn off to only select, pan and zoom. */
        editable?: boolean
        /** Turn off to leave out the 3D view, and never load three.js. */
        modelView?: boolean
        /** Lets the user choose a file for a File Path parameter. Without it, the menu doesn't offer that. */
        pickFile?: (parameter: FilePickContext) => Promise<FilePickResult | null>
    }>(),
    { editable: true, modelView: true }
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
    /** The user asked for something that only your app can show. */
    'edit-script': [script: ScriptEditorContext]
    'edit-cluster': [cluster: ClusterEditContext]
    'view-cluster': [cluster: ClusterViewContext]
    'select-locked-template': [template: LockedTemplateContext]
    'attach-models': []
    /** What the user is doing, at most once per frame. Send it to other people, who pass it in as `presence`. */
    activity: [activity: NodePenActivity]
}>()

provideNodesPopup()

const ui = useNodePenUi('editor')
</script>

<template>
    <!-- The store is one instance per page load, so on a server every request would share it. -->
    <ClientOnly>
        <div :class="ui()" v-bind="$attrs">
            <NodePenCanvas
                v-bind="$props"
                @update:document="$emit('update:document', $event)"
                @undo="$emit('undo')"
                @redo="$emit('redo')"
                @port-added="$emit('port-added', $event)"
                @port-removed="$emit('port-removed', $event)"
                @edit-script="$emit('edit-script', $event)"
                @edit-cluster="$emit('edit-cluster', $event)"
                @view-cluster="$emit('view-cluster', $event)"
                @select-locked-template="$emit('select-locked-template', $event)"
                @attach-models="$emit('attach-models')"
                @activity="$emit('activity', $event)"
            />
            <NodePenModelView v-if="modelView" />
        </div>
        <!-- Beside the canvas and not in it, so that the canvas doesn't pan or select when you use them. -->
        <NodePenPopups />
    </ClientOnly>
</template>
