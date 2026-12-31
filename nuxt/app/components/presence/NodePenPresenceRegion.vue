<script setup lang="ts">
import { computed } from 'vue'
import { useInterpolatedPoint } from '../../composables/useInterpolatedPoint'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { getRegionBox } from '../../lib/regionBox'

/** The rectangle in which someone else is selecting nodes. */
const props = defineProps<{ sessionId: string; part: 'fill' | 'border' }>()

const region = useNodesStore(({ presence }) => presence.selectionRegions[props.sessionId])
const to = useInterpolatedPoint(() => region.value?.to)

const box = computed(() => (region.value && to.value ? getRegionBox({ from: region.value.from, to: to.value }) : null))

const ui = useNodePenUi('presence')
const regionUi = useNodePenUi('region')
</script>

<template>
    <rect
        v-if="box"
        :class="[regionUi(part), part === 'border' && ui('region')]"
        v-bind="box"
        vector-effect="non-scaling-stroke"
    />
</template>
