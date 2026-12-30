<script setup lang="ts">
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
import { provideNodesPopup } from '../composables/useNodesPopup'

// The editor also renders its menus, so classes from the app go on the canvas.
defineOptions({ inheritAttrs: false })

withDefaults(
    defineProps<{
        document: Document
        templates: NodeTemplate[]
        solution?: DocumentSolutionData | null
        preferences?: Partial<DocumentPreferences>
        /** Turn off to only select, pan and zoom. */
        editable?: boolean
        /** Lets the user choose a file for a File Path parameter. Without it, the menu doesn't offer that. */
        pickFile?: (parameter: FilePickContext) => Promise<FilePickResult | null>
    }>(),
    { editable: true }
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
}>()

provideNodesPopup()
</script>

<template>
    <!-- The store is one instance per page load, so on a server every request would share it. -->
    <ClientOnly>
        <NodePenCanvas
            v-bind="{ ...$attrs, ...$props }"
            @update:document="$emit('update:document', $event)"
            @undo="$emit('undo')"
            @redo="$emit('redo')"
            @port-added="$emit('port-added', $event)"
            @port-removed="$emit('port-removed', $event)"
            @edit-script="$emit('edit-script', $event)"
            @edit-cluster="$emit('edit-cluster', $event)"
            @view-cluster="$emit('view-cluster', $event)"
            @select-locked-template="$emit('select-locked-template', $event)"
        />
        <!-- Beside the canvas and not in it, so that the canvas doesn't pan or select when you use them. -->
        <NodePenPopups />
    </ClientOnly>
</template>
