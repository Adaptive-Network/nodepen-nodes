<script setup lang="ts">
import type { Document, DocumentPreferences, DocumentSolutionData, NodeTemplate } from '@nodepen/nodes/core'

defineProps<{
    document: Document
    templates: NodeTemplate[]
    solution?: DocumentSolutionData | null
    preferences?: Partial<DocumentPreferences>
}>()
</script>

<template>
    <!-- The store is one instance per page load, so on a server every request would share it. -->
    <ClientOnly>
        <NodePenCanvas :document :templates :solution :preferences />
    </ClientOnly>
</template>
