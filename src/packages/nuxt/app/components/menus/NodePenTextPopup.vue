<script setup lang="ts">
import { computed, ref } from 'vue'
import { Popover, PopoverContent } from '@ui-sdk/vue/popover'
import {
    createSingleValue,
    getDataTreeValueString,
    getNodeDimensions,
    getNodeTypeForTemplate,
    saveDocument,
    store,
    tryGetSingleValue,
    tryGetTemplate,
} from '@adaptive-network/nodepen-core'
import type { DataTreeValueType } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useOpenOnMount } from '../../composables/useOpenOnMount'
import type { NodesPopup } from '../../composables/useNodesPopup'
import { editNode } from '../../lib/edit'
import { getPortText } from '../../lib/portLabel'

/** A small field for the name or the value of a port. */
const props = defineProps<{ popup: NodesPopup & { type: 'text' } }>()
const emit = defineEmits<{ close: [popup: NodesPopup] }>()

const { field, nodeId, portId } = props.popup
const state = store.getState()
const node = state.document.nodes[nodeId]
const port = getPortText(state, nodeId, portId, node && portId in node.outputs ? 'output' : 'input')

/** A name can be anything, and a value has to fit the type of the port. */
const type = field === 'label' ? 'string' : port?.typeName ?? 'string'

const text = ref(
    field === 'label' ? port?.label ?? '' : getDataTreeValueString(tryGetSingleValue(node?.values[portId]) ?? undefined)
)

const PATTERNS: Record<string, RegExp> = {
    boolean: /^(true|false)$/,
    number: /^[+-]?\d+(\.\d+)?$/,
    integer: /^[+-]?\d+$/,
}

const isValid = computed(() => PATTERNS[type]?.test(text.value) ?? true)

const saveLabel = (): void => {
    store.getState().dispatch.apply((state) => {
        const node = state.document.nodes[nodeId]
        const template = node && tryGetTemplate(node.templateId)

        if (!node || !template) {
            return
        }

        const configuration = (node.portConfigurations[portId] ??= { label: null, flags: [] })
        // An empty name brings the default one back.
        configuration.label = text.value.trim() ? text.value : null

        // These nodes are as wide as their longest port names.
        if (['generic-node', 'expression', 'script'].includes(getNodeTypeForTemplate(template))) {
            const { anchors, dimensions } = getNodeDimensions(node, template, state.ui.preferences)

            Object.assign(node.anchors, anchors)
            Object.assign(node.dimensions, dimensions)
        }

        saveDocument(state)
    })
}

const save = (): void => {
    if (!isValid.value) {
        return
    }

    if (field === 'label') {
        saveLabel()
    } else {
        editNode(nodeId, (node) => {
            node.values[portId] = createSingleValue(text.value, type as DataTreeValueType)
        })
    }

    emit('close', props.popup)
}

const isOpen = useOpenOnMount()
const ui = useNodePenUi('menu')
</script>

<template>
    <Popover :open="isOpen" @update:open="$event || $emit('close', popup)">
        <PopoverContent
            :class="ui()"
            :anchor="{ x: popup.x, y: popup.y }"
            side="bottom"
            align="start"
            :side-offset="0"
            :aria-label="field === 'label' ? 'Set label' : `Set ${type} value`"
            initial-focus="input"
        >
            <form :class="ui('form')" @submit.prevent="save">
                <input
                    v-model="text"
                    :class="ui('input')"
                    :placeholder="`Set ${type}...`"
                    :aria-label="field === 'label' ? 'Label' : 'Value'"
                    :aria-invalid="!isValid || undefined"
                    autocomplete="off"
                    spellcheck="false"
                    @focus="($event.currentTarget as HTMLInputElement).select()"
                >
                <button :class="ui('submit')" type="submit" aria-label="Save">
                    <NodePenIcon path="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" :size="20" />
                </button>
            </form>
        </PopoverContent>
    </Popover>
</template>
