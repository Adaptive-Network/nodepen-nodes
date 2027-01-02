<script setup lang="ts">
import { computed } from 'vue'
import { getWirePath } from '@adaptive-network/nodepen-core'
import type { NodeHighlight } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodeReference } from '../../composables/useNodeReference'

// @lat: [[nuxt-layer#Overlay#Highlights]]
/** An outline around a node or a port, or along a wire. It is under the nodes, so that it never covers what it is about. */
const props = defineProps<{ highlight: NodeHighlight }>()

const MARGIN = 7

const target = useNodeReference(() => props.highlight)
const source = useNodeReference(() => props.highlight.source)

const wire = computed(() => {
    const { portId } = props.highlight

    return props.highlight.source && portId !== undefined && source.value && target.value
        ? getWirePath(source.value.world, target.value.world)
        : null
})

const ui = useNodePenUi('highlight')
</script>

<template>
    <g v-if="target" :data-tone="highlight.tone ?? 'info'" :data-highlight-node-id="highlight.nodeId" pointer-events="none">
        <path v-if="wire" :class="ui('wire')" :d="wire" />
        <circle v-if="highlight.portId !== undefined" :class="ui('port')" :cx="target.world.x" :cy="target.world.y" r="14" />
        <rect
            v-else
            :class="ui('node')"
            :x="target.world.x - MARGIN"
            :y="target.world.y - MARGIN"
            :width="target.world.width + MARGIN * 2"
            :height="target.world.height + MARGIN * 2"
            rx="13"
        />
    </g>
</template>
