<script setup lang="ts">
import { computed } from 'vue'
import { getWirePath } from '@adaptive-network/nodepen-core'
import type { DocumentPresence, NodePortReference } from '@adaptive-network/nodepen-core'
import { useInterpolatedPoint } from '../../composables/useInterpolatedPoint'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodePosition } from '../../composables/useNodePosition'
import { useNodesStore } from '../../composables/useNodesStore'
import { getWireArrow } from '../../lib/shapes'

/** A wire that someone else is drawing. */
const props = defineProps<{ sessionId: string; wire: DocumentPresence['wires'][string][number] }>()

const useAnchor = (port: () => NodePortReference | null) => {
    const position = useNodePosition(() => port()?.nodeInstanceId ?? '')
    const anchor = useNodesStore(({ document }) => {
        const { nodeInstanceId = '', portInstanceId = '' } = port() ?? {}

        return document.nodes[nodeInstanceId]?.anchors[portInstanceId]
    })

    return computed(() =>
        position.value && anchor.value
            ? { x: position.value.x + anchor.value.dx, y: position.value.y + anchor.value.dy }
            : null
    )
}

const from = useAnchor(() => props.wire.portAnchor)
const target = useAnchor(() => props.wire.targetAnchor)

const latestCursor = useNodesStore(({ presence }) => presence.cursors[props.sessionId])
const cursor = useInterpolatedPoint(() => latestCursor.value)

const isOutput = useNodesStore(({ document }) => {
    const { nodeInstanceId, portInstanceId } = props.wire.portAnchor

    return portInstanceId in (document.nodes[nodeInstanceId]?.outputs ?? {})
})

const drawn = computed(() => {
    const to = target.value ?? cursor.value

    if (!from.value || !to) {
        return null
    }

    return {
        path: isOutput.value ? getWirePath(from.value, to) : getWirePath(to, from.value),
        arrow: target.value ? null : getWireArrow(to, isOutput.value),
    }
})

const ui = useNodePenUi('wire')
</script>

<template>
    <g v-if="drawn" data-live>
        <path :class="ui('line')" :d="drawn.path" />
        <path v-if="drawn.arrow" :class="ui('arrow')" :d="drawn.arrow" />
    </g>
</template>
