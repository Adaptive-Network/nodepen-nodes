<script setup lang="ts">
import type { Document, NodeTemplate } from '@nodepen/nodes/core'

defineProps<{
    document: Document
    templates: NodeTemplate[]
}>()
</script>

<template>
    <!-- The store is one instance per page load, so on a server every request would share it. -->
    <ClientOnly>
        <NodePenCanvas :document :templates />
    </ClientOnly>
</template>
