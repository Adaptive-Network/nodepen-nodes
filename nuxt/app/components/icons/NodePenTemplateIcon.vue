<script setup lang="ts">
import { applyFallbackIcon, getIconAsImage } from '@nodepen/nodes/core'
import type { NodeTemplate } from '@nodepen/nodes/core'

defineProps<{ template: NodeTemplate }>()
</script>

<template>
    <!-- The name of the component is always beside it. -->
    <img :src="getIconAsImage(template)" alt="" @error="applyFallbackIcon($event as any)">
</template>
