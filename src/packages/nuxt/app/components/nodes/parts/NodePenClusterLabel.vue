<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@adaptive-network/nodepen-core'
import type { DocumentCluster } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { useNodePosition } from '../../../composables/useNodePosition'
import { useNodesStore } from '../../../composables/useNodesStore'
import { vFitText } from '../../../lib/fitText'

/** The name and version under a cluster. Drawn below all nodes, so that it never covers one. */
const props = defineProps<{ cluster: DocumentCluster }>()

const HEIGHT = 32
const PADDING = 8
const VERSION_WIDTH = 36

const node = useNodesStore((state) => state.document.nodes[props.cluster.nodeInstanceId])
const position = useNodePosition(() => props.cluster.nodeInstanceId)

/** A live cluster always shows the latest version. */
const isLive = computed(() => props.cluster.ref?.versionId === null)
const name = computed(() => (props.cluster.ref ? props.cluster.meta?.documentName : 'Empty Cluster'))

const version = computed(() => {
    const index = props.cluster.meta?.documentVersionIndex

    return props.cluster.ref && !isLive.value && typeof index === 'number' ? `R${String(index).padStart(3, '0')}` : ''
})

const ui = useNodePenUi('cluster')
</script>

<template>
    <g v-if="node && position" :transform="`translate(${position.x} ${position.y})`">
        <rect :class="ui('label')" :width="node.dimensions.width" :height="node.dimensions.height + HEIGHT" rx="7" />
        <text
            v-fit-text="node.dimensions.width - PADDING * 2 - (version ? VERSION_WIDTH + PADDING : 0)"
            :class="ui('name')"
            :x="isLive ? node.dimensions.width / 2 : PADDING"
            :y="node.dimensions.height + HEIGHT / 2 + 1"
            :font-size="DIMENSIONS.NODE_VALUE_FONT_SIZE"
            :text-anchor="isLive ? 'middle' : 'start'"
        >{{ name }}</text>
        <text
            v-if="version"
            v-fit-text="VERSION_WIDTH"
            :class="ui('name')"
            :x="node.dimensions.width - PADDING"
            :y="node.dimensions.height + HEIGHT / 2"
            :font-size="DIMENSIONS.NODE_VALUE_FONT_SIZE"
            text-anchor="end"
        >{{ version }}</text>
    </g>
</template>
