<script setup lang="ts">
import { computed } from 'vue'
import { clamp, createSingleValue, expireSolution, getNumberSliderConfig, store, tryCreateSingleValue } from '@adaptive-network/nodepen-core'
import type { BooleanToggleConfig, DataTree } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import { useNodesStore } from '../../composables/useNodesStore'
import { getControlEditor, getControlText, getPortValues } from '../../lib/controls'
import { editNode, pickFile } from '../../lib/edit'
import { ICONS } from '../../lib/icons'

/** The value of an input, with the field that changes it, or the value of an output as text. */
const props = defineProps<{ kind: 'input' | 'output'; nodeId: string; portId: string; type: string }>()

const popup = useNodesPopup()

const canEdit = useNodesStore(({ app, callbacks }) => ({
    values: !!app.flags.isControlsEditable,
    files: !!callbacks.onPickFile,
}), (a, b) => a.values === b.values && a.files === b.files)

const node = useNodesStore((state) => state.document.nodes[props.nodeId])
const values = useNodesStore((state) => getPortValues(state, props.nodeId, props.portId))

const kindOfValue = computed(() => (node.value ? getControlEditor(node.value, props.type) : null))
const text = computed(() => (node.value ? getControlText(node.value, values.value, kindOfValue.value) : ''))

const editor = computed(() => {
    const isAllowed = props.kind === 'input' && canEdit.value.values && (kindOfValue.value !== 'file' || canEdit.value.files)

    return isAllowed ? kindOfValue.value : null
})

const slider = computed(() => node.value && getNumberSliderConfig(node.value))

const setValue = (value: DataTree | undefined): void => {
    if (value) {
        editNode(props.nodeId, (node) => {
            node.values[props.portId] = value
        })
    }
}

const toSliderValue = (input: string): DataTree | undefined => {
    const { min, max, precision } = slider.value!
    const value = Number.parseFloat(input)

    return Number.isNaN(value) ? undefined : createSingleValue(clamp(value, min, max).toFixed(precision), 'number')
}

/** Only shows the value. A new solution for every pixel would be too much. */
const slide = (e: Event): void => store.getState().dispatch.apply((state) => {
    const node = state.document.nodes[props.nodeId]
    const value = toSliderValue((e.target as HTMLInputElement).value)

    if (node && value) {
        node.values[props.portId] = value
    }
})

const saveSlide = (): void => store.getState().dispatch.apply(expireSolution)

const setBoolean = (value: boolean): void => {
    if (editor.value === 'toggle') {
        editNode(props.nodeId, ({ nodeConfiguration }) => {
            ;(nodeConfiguration as BooleanToggleConfig).value = value
        })
    } else {
        setValue(createSingleValue(String(value), 'boolean'))
    }
}

const openOptions = (e: MouseEvent): void => {
    const { left, bottom } = (e.currentTarget as Element).getBoundingClientRect()

    popup.value = { type: 'menu', target: { type: 'options', id: props.nodeId }, x: left, y: bottom }
}

const openColor = (): void => {
    popup.value = { type: 'form', form: 'color', id: props.nodeId }
}

const pick = (): void => {
    if (editor.value === 'file') {
        void pickFile(props.nodeId, props.portId)
    } else {
        store.getState().dispatch.startModelSelection(props.nodeId, props.portId, props.type as never)
    }
}

const ui = useNodePenUi('sidebar')
</script>

<template>
    <template v-if="editor === 'slider' && slider">
        <NodePenDraftField :class="ui('number')" :value="text" inputmode="decimal" aria-label="Value" @save="setValue(toSliderValue($event))" />
        <input
            :class="ui('slider')"
            type="range"
            :min="slider.min"
            :max="slider.max"
            :step="10 ** -slider.precision"
            :value="text"
            aria-label="Value"
            @input="slide"
            @change="saveSlide"
        >
    </template>
    <template v-else-if="editor === 'toggle' || editor === 'boolean'">
        <label v-for="option in [true, false]" :key="String(option)" :class="ui('choice')">
            <input
                type="radio"
                :name="`${nodeId},${portId}`"
                :checked="text === (option ? 'True' : 'False')"
                @change="setBoolean(option)"
            >
            {{ option ? 'True' : 'False' }}
        </label>
    </template>
    <NodePenDraftField
        v-else-if="editor === 'text'"
        :value="text"
        :placeholder="`Set ${type} value`"
        aria-label="Value"
        @save="setValue(tryCreateSingleValue($event, type as never))"
    />
    <button v-else-if="editor === 'options'" :class="ui('action')" type="button" aria-haspopup="menu" @click="openOptions">
        <span :class="ui('text')">{{ text }}</span>
        <NodePenIcon :path="ICONS.down" :size="12" />
    </button>
    <button v-else-if="editor === 'color'" :class="ui('action')" type="button" @click="openColor">
        <!-- The colour is the node's value, so it is not part of the theme. -->
        <span :class="ui('swatch')" :style="{ background: text }" />
        <span :class="ui('text')">{{ text }}</span>
    </button>
    <button v-else-if="editor" :class="ui('action')" type="button" @click="pick">
        <span :class="ui('text')" :data-empty="!text || undefined">{{ text || `Set ${type === 'file' ? 'file path' : type}` }}</span>
        <NodePenIcon :path="ICONS.next" :size="12" />
    </button>
    <span v-else :class="ui('text')" :title="text" :data-empty="!text || undefined">{{ text || 'No data' }}</span>
</template>
