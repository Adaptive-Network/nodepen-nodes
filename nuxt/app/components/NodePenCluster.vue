<script setup lang="ts">
import { computed, useId } from 'vue'
import { DIMENSIONS, getClusterByNodeInstanceId, getPortTemplateFromConfiguration } from '@nodepen/nodes/core'
import type { DocumentNode } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { useNodesStore } from '../composables/useNodesStore'
import { getNodeOutline } from '../lib/shapes'

const props = defineProps<{ node: DocumentNode }>()

const { CLUSTER_PREVIEW_HEIGHT: HEIGHT, CLUSTER_PREVIEW_WIDTH: WIDTH } = DIMENSIONS

const thumbnail = useNodesStore(
    (state) => getClusterByNodeInstanceId(state.document, props.node.instanceId)?.meta?.documentThumbnailUrl
)

/** A cluster has no template: each port describes itself in the document. */
const ports = computed(() =>
    (['input', 'output'] as const).flatMap((direction) =>
        Object.keys(props.node[`${direction}s`]).flatMap((id) => {
            const template = getPortTemplateFromConfiguration(props.node, id, direction)

            return template ? [{ id, direction, template }] : []
        })
    )
)

const box = { width: WIDTH, height: HEIGHT, rx: 7 }

const clipId = useId()
const ui = useNodePenUi('cluster')
</script>

<template>
    <NodePenNodeBody :node :outline="getNodeOutline(node.dimensions.width, node.dimensions.height)" />
    <g :transform="`translate(${node.anchors.labelDeltaX.dx - WIDTH / 2} ${(node.dimensions.height - HEIGHT) / 2})`">
        <rect :class="ui('preview')" v-bind="box" />
        <g v-if="thumbnail" :clip-path="`url(#${clipId})`">
            <clipPath :id="clipId"><rect v-bind="box" /></clipPath>
            <image :href="thumbnail" :width="WIDTH" :height="HEIGHT" preserveAspectRatio="xMidYMid slice" />
            <rect :class="ui('preview-inset')" v-bind="box" y="1" :height="HEIGHT - 1" />
        </g>
        <rect :class="ui('preview-border')" v-bind="box" y="1" :height="HEIGHT - 1" />
    </g>
    <NodePenPort
        v-for="{ id, direction, template } in ports"
        :key="id"
        :node
        :port-id="id"
        :direction
        :template
        plain
    />
</template>
