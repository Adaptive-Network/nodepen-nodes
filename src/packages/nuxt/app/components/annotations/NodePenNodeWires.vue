<script setup lang="ts">
import { computed } from 'vue'
import { useNodesStore } from '../../composables/useNodesStore'

const props = defineProps<{ id: string }>()

const sources = useNodesStore((state) => {
    const node = state.document.nodes[props.id]

    // The copies in a copy-drag get their wires when they are placed.
    return node?.status.isProvisional ? undefined : node?.sources
})

const wires = computed(() =>
    Object.entries(sources.value ?? {}).flatMap(([portId, from]) =>
        from.map((source) => ({
            key: [source.nodeInstanceId, source.portInstanceId, portId].join(),
            from: source,
            to: { nodeInstanceId: props.id, portInstanceId: portId },
        }))
    )
)
</script>

<template>
    <NodePenWire v-for="wire in wires" :key="wire.key" :from="wire.from" :to="wire.to" />
</template>
