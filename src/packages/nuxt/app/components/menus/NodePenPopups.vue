<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import {
    colorValueStringToRgb,
    createSingleValue,
    getColorSwatchConfig,
    hexToRgb,
    rgbToColorValueString,
    rgbToHex,
    tryGetSingleValue,
} from '@adaptive-network/nodepen-core'
import type { ColorSwatchConfig, RGB } from '@adaptive-network/nodepen-core'
import { useCanvasPress } from '../../composables/useCanvasPress'
import { useNodesPopup } from '../../composables/useNodesPopup'
import type { NodesPopup } from '../../composables/useNodesPopup'
import { useNodesStore } from '../../composables/useNodesStore'
import { editGroup, editNode } from '../../lib/edit'

/** Shows the menu, dialog or search box that is open. */
const popup = useNodesPopup()
useCanvasPress()

const formId = computed(() => (popup.value?.type === 'form' ? popup.value.id : ''))
const node = useNodesStore((state) => state.document.nodes[formId.value])
const group = useNodesStore((state) => state.document.groups[formId.value])

// Another user, or an undo, can remove what you have open.
watchEffect(() => {
    if (formId.value && !node.value && !group.value) {
        popup.value = null
    }
})

/** Closes a popup, but not the one that may have replaced it already. */
const close = (from: NodesPopup): void => {
    if (popup.value === from) {
        popup.value = null
    }
}

const color = computed((): RGB => {
    if (group.value) {
        return hexToRgb(group.value.color) ?? { r: 65, g: 65, b: 65 }
    }

    if (node.value?.nodeConfiguration && 'r' in node.value.nodeConfiguration) {
        const { r, g, b } = getColorSwatchConfig(node.value)

        return { r, g, b }
    }

    const value = tryGetSingleValue(node.value?.values.input)?.value

    return (value && colorValueStringToRgb(value)) || { r: 243, g: 149, b: 50 }
})

const saveColor = (rgb: RGB): void => {
    const id = formId.value

    if (group.value) {
        editGroup(id, (current) => {
            current.color = rgbToHex(rgb)
        })
    } else {
        editNode(id, (current) => {
            if (current.nodeConfiguration && 'r' in current.nodeConfiguration) {
                Object.assign(current.nodeConfiguration as ColorSwatchConfig, rgb)
            } else {
                current.values.input = createSingleValue(rgbToColorValueString(rgb), 'color')
            }
        })
    }

    popup.value = null
}

const closeForm = (): void => {
    popup.value = null
}
</script>

<template>
    <template v-if="popup?.type === 'form'">
        <NodePenColorForm v-if="popup.form === 'color' && (node || group)" :color @submit="saveColor" @close="closeForm" />
        <template v-else-if="node">
            <NodePenExpressionForm v-if="popup.form === 'expression'" :node @close="closeForm" />
            <NodePenGradientForm v-else-if="popup.form === 'gradient'" :node @close="closeForm" />
            <NodePenGraphMapperForm v-else-if="popup.form === 'graph-mapper'" :node @close="closeForm" />
            <NodePenMdSliderForm v-else-if="popup.form === 'md-slider'" :node @close="closeForm" />
            <NodePenNumberSliderForm v-else-if="popup.form === 'number-slider'" :node @close="closeForm" />
            <NodePenValueListForm v-else-if="popup.form === 'value-list'" :node @close="closeForm" />
        </template>
    </template>
    <template v-else-if="popup">
        <!-- The key makes a new popup for every place that you open one. -->
        <NodePenMenu v-if="popup.type === 'menu'" :key="`${popup.x},${popup.y}`" :popup @close="close" />
        <NodePenTextPopup v-else-if="popup.type === 'text'" :popup @close="close" />
        <NodePenSearch v-else-if="popup.type === 'search'" :key="`${popup.x},${popup.y}`" :popup @close="close" />
    </template>
    <NodePenTooltip />
</template>
