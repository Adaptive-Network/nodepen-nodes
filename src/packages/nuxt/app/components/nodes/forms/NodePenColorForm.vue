<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import { hexToRgb, rgbToHex } from '@adaptive-network/nodepen-core'
import type { RGB } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'

const props = defineProps<{ color: RGB }>()
defineEmits<{ submit: [color: RGB]; close: [] }>()

const color = shallowRef(props.color)
const hex = ref(rgbToHex(props.color))

/** Shows the colour that the text stands for, also when the text is wrong or not finished. */
const tidy = (): void => {
    hex.value = rgbToHex(color.value)
}

watch(color, (rgb) => {
    // Not while you type a hex colour, because that would change the text under your cursor.
    if (hexToRgb(hex.value) === null || rgbToHex(hexToRgb(hex.value)!) !== rgbToHex(rgb)) {
        tidy()
    }
})

const setChannel = (channel: keyof RGB, text: string): void => {
    const value = Number.parseInt(text, 10) || 0

    color.value = { ...color.value, [channel]: Math.min(255, Math.max(0, value)) }
}

const setHex = (text: string): void => {
    hex.value = text
    color.value = hexToRgb(text) ?? color.value
}

const ui = useNodePenUi('dialog')
const fieldUi = useNodePenUi('field')
</script>

<template>
    <NodePenDialog label="Color" @submit="$emit('submit', color)" @close="$emit('close')">
        <div :class="[ui('section'), ui('section-centred')]">
            <NodePenColorWheel v-model="color" />
        </div>
        <div :class="[ui('section'), ui('row')]" data-compact>
            <label v-for="channel in (['r', 'g', 'b'] as const)" :key="channel" :class="ui('range')">
                <span :class="ui('label')">{{ channel.toUpperCase() }}</span>
                <NodePenField
                    :class="fieldUi('channel')"
                    type="number"
                    min="0"
                    max="255"
                    :model-value="String(color[channel])"
                    @update:model-value="setChannel(channel, String($event))"
                />
            </label>
        </div>
        <label :class="[ui('section'), ui('row')]" data-compact>
            <span :class="ui('label')">Hex</span>
            <NodePenField :model-value="hex" @update:model-value="setHex" @blur="tidy" />
        </label>
    </NodePenDialog>
</template>
