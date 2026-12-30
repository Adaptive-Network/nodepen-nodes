<script setup lang="ts">
import type { Document, DocumentPreferences, DocumentSolutionData, NodeTemplate, PortMutationContext } from '@nodepen/nodes/core'

withDefaults(
    defineProps<{
        document: Document
        templates: NodeTemplate[]
        solution?: DocumentSolutionData | null
        preferences?: Partial<DocumentPreferences>
        /** Turn off to only select, pan and zoom. */
        editable?: boolean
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
}>()
</script>

<template>
    <!-- The store is one instance per page load, so on a server every request would share it. -->
    <ClientOnly>
        <NodePenCanvas
            v-bind="$props"
            @update:document="$emit('update:document', $event)"
            @undo="$emit('undo')"
            @redo="$emit('redo')"
            @port-added="$emit('port-added', $event)"
            @port-removed="$emit('port-removed', $event)"
        />
    </ClientOnly>
</template>
