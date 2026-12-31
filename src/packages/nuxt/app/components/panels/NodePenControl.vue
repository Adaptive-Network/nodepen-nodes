<script setup lang="ts">
import { computed } from 'vue'
import { commitCameraAnchor, getNodeTypeForTemplate, saveDocument, store, tryGetTemplate } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { ICONS } from '../../lib/icons'
import { getPortText } from '../../lib/portLabel'
import { getControlType } from '../../lib/controls'

/** One input or output of the script: its name and its value. */
const props = defineProps<{ kind: 'input' | 'output'; nodeId: string; portId: string }>()

const HAS_NAMED_PORTS = new Set(['generic-node', 'expression', 'script', 'cluster'])

const { apply, moveControl } = store.getState().dispatch

const isEditable = useIsEditable()

/** Both ports of a parameter share one name, which is kept on its input. */
const labelPortId = computed(() => {
    const templateId = store.getState().document.nodes[props.nodeId]?.templateId ?? ''

    return getNodeTypeForTemplate(tryGetTemplate(templateId)) === 'generic-parameter' ? 'input' : props.portId
})

const label = useNodesStore((state) => {
    const node = state.document.nodes[props.nodeId]
    const template = node && state.templates[node.templateId]

    // The port of a slider or a list has no name that says anything.
    if (template && !HAS_NAMED_PORTS.has(getNodeTypeForTemplate(template))) {
        return node.portConfigurations[labelPortId.value]?.label ?? template.name
    }

    const direction = labelPortId.value in (node?.inputs ?? {}) ? 'input' : 'output'

    return getPortText(state, props.nodeId, labelPortId.value, direction)?.label ?? ''
})
const type = useNodesStore((state) => getControlType(state, props.nodeId, props.portId))

const rename = (label: string): void => apply((state) => {
    const node = state.document.nodes[props.nodeId]

    if (node) {
        ;(node.portConfigurations[labelPortId.value] ??= { label: null, flags: [] }).label = label
        saveDocument(state)
    }
})

const locate = (): void => apply((state) => {
    const node = state.document.nodes[props.nodeId]

    if (node) {
        const { position, dimensions } = node

        state.camera.position = { x: position.x + dimensions.width / 2, y: -(position.y + dimensions.height / 2) }
        commitCameraAnchor(state)
        state.registry.selection.nodes = [props.nodeId]
    }
})

const move = (by: number): void => moveControl(props.kind, props.nodeId, props.portId, by)

const ui = useNodePenUi('sidebar')
</script>

<template>
    <div :class="ui('control')" role="group" :aria-label="label" :data-kind="kind">
        <svg width="20" height="20" aria-hidden="true"><NodePenPortIcon :type :x="0" :y="0" /></svg>
        <NodePenDraftField :value="label" :disabled="!isEditable" aria-label="Name" @save="rename" />
        <button :class="ui('tool')" type="button" aria-label="Find" title="Find" @click="locate">
            <NodePenIcon :path="ICONS.search" :size="12" />
        </button>
        <template v-if="isEditable">
            <button :class="ui('tool')" type="button" aria-label="Move up" title="Move up" @click="move(-1)">
                <NodePenIcon :path="ICONS.up" :size="12" />
            </button>
            <button :class="ui('tool')" type="button" aria-label="Move down" title="Move down" @click="move(1)">
                <NodePenIcon :path="ICONS.down" :size="12" />
            </button>
        </template>
        <div :class="ui('value')">
            <NodePenControlValue :kind :node-id :port-id :type />
        </div>
    </div>
</template>
