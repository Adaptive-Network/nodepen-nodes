<script setup lang="ts">
import { ref } from 'vue'
import { clamp, createSingleValue, getNumberSliderConfig, tryGetSingleValue } from '@adaptive-network/nodepen-core'
import type { DocumentNode, NumberSliderConfig } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { parseDomain, toText } from '../../../lib/domain'
import { editNode } from '../../../lib/edit'

const props = defineProps<{ node: DocumentNode }>()
const emit = defineEmits<{ close: [] }>()

const PRECISIONS = [0, 1, 2, 3] as const

const config = getNumberSliderConfig(props.node)
const { input, output } = props.node.values
const initialValue = (tryGetSingleValue(input) ?? tryGetSingleValue(output))?.value ?? '0'

const precision = ref<NumberSliderConfig['precision']>(config.precision)
const domain = ref(toText(config, (value) => value.toFixed(config.precision)))
const value = ref(initialValue)

/** Puts the range in order, moves the value inside it and rounds all three. */
const tidy = (): void => {
    const format = (value: number): string => value.toFixed(precision.value)
    const { min, max } = parseDomain(domain.value, config)
    const typed = Number.parseFloat(value.value)

    domain.value = toText({ min, max }, format)
    value.value = format(clamp(Number.isNaN(typed) ? Number.parseFloat(initialValue) : typed, min, max))
}

const save = (): void => {
    tidy()
    editNode(props.node.instanceId, (node) => {
        node.values.input = createSingleValue(value.value, 'number')
        node.nodeConfiguration = {
            min: Number.parseFloat(domain.value.min),
            max: Number.parseFloat(domain.value.max),
            precision: precision.value,
        }
    })
    emit('close')
}

const ui = useNodePenUi('dialog')
const fieldUi = useNodePenUi('field')
</script>

<template>
    <NodePenDialog label="Slider settings" initial-focus="[data-initial-focus]" @submit="save" @close="$emit('close')">
        <div :class="ui('section')">
            <label :class="ui('row')">
                <span :class="ui('label')">Min</span>
                <NodePenField v-model="domain.min" @blur="tidy" />
            </label>
            <label :class="ui('row')">
                <span :class="ui('label')">Max</span>
                <NodePenField v-model="domain.max" @blur="tidy" />
            </label>
            <label :class="ui('row')">
                <span :class="ui('label')">Value</span>
                <NodePenField v-model="value" data-initial-focus @blur="tidy" />
            </label>
        </div>
        <fieldset :class="[ui('section'), ui('row')]">
            <legend :class="ui('label')">Precision</legend>
            <span :class="fieldUi('choices')">
                <label v-for="option in PRECISIONS" :key="option" :class="fieldUi('choice')">
                    <input v-model="precision" type="radio" name="precision" :value="option" @change="tidy">
                    {{ option }}
                </label>
            </span>
        </fieldset>
    </NodePenDialog>
</template>
