<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { DIMENSIONS, getNodeExtents, store } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { useRemoteDrags } from '../../composables/useRemoteDrags'
import { useSelectionDrag } from '../../composables/useSelectionDrag'

const props = defineProps<{ id: string }>()

const {
    GROUP_BORDER_RADIUS: RADIUS,
    GROUP_FILL_OPACITY: FILL_OPACITY,
    GROUP_LABEL_GAP: LABEL_GAP,
    GROUP_LABEL_HEIGHT: LABEL_HEIGHT,
    GROUP_LABEL_PADDING_X: LABEL_PADDING,
    GROUP_PADDING: PADDING,
    NODE_LABEL_FONT_SIZE: FONT_SIZE,
} = DIMENSIONS

const group = useNodesStore((state) => state.document.groups[props.id])
const isSelected = useNodesStore((state) => state.registry.selection.groups.includes(props.id))

const remoteDrags = useRemoteDrags()

/** The rectangle around the group's nodes, as `[x, y, width, height]`. */
const box = useNodesStore(
    ({ document, registry: { drag } }) => {
        let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]

        for (const id of document.groups[props.id]?.items.nodes ?? []) {
            const node = document.nodes[id]

            if (!node) {
                continue
            }

            const isDragged = drag.isActive && !drag.isCopyActive && drag.includedNodeIds[id]
            const remote = remoteDrags.get(id) ?? node.position
            const { dx, dy } = isDragged ? drag : { dx: remote.x - node.position.x, dy: remote.y - node.position.y }
            const { from, to } = getNodeExtents(node)

            left = Math.min(left, from.x + dx)
            top = Math.min(top, from.y + dy)
            right = Math.max(right, to.x + dx)
            bottom = Math.max(bottom, to.y + dy)
        }

        return left === Infinity
            ? null
            : [left - PADDING, top - PADDING, right - left + PADDING * 2, bottom - top + PADDING * 2]
    },
    (a, b) => String(a) === String(b)
)

const listeners = useSelectionDrag((mode) => {
    store.getState().dispatch.apply(({ registry: { selection } }) => {
        const others = selection.groups.filter((id) => id !== props.id)

        if (mode === 'remove') {
            selection.groups = others
        } else if (mode === 'add') {
            selection.groups = [...others, props.id]
        } else if (!isSelected.value) {
            // Keeps a wider selection when you start to drag from inside it.
            selection.groups = [props.id]
            selection.nodes = []
        }
    })
})

const label = computed(() => group.value?.label?.trim())
const labelElement = useTemplateRef<SVGTextElement>('text')
const labelWidth = shallowRef(0)

const measure = (): void => {
    labelWidth.value = labelElement.value?.getComputedTextLength() ?? 0
}

onMounted(measure)
watch(label, measure, { flush: 'post' })

const ui = useNodePenUi('group')
</script>

<template>
    <!-- The colour is saved in the document, so it is set here and not in the theme. -->
    <g
        v-if="group && box"
        :data-group-id="id"
        :data-selected="isSelected || undefined"
        :style="{ '--np-group-color': group.color }"
        :transform="`translate(${box[0]} ${box[1]})`"
        v-on="listeners"
    >
        <rect :class="ui('backdrop')" :width="box[2]" :height="box[3]" :rx="RADIUS" />
        <rect :class="ui('fill')" :width="box[2]" :height="box[3]" :rx="RADIUS" :fill-opacity="FILL_OPACITY" />
        <rect :class="ui('border')" :width="box[2]" :height="box[3]" :rx="RADIUS" vector-effect="non-scaling-stroke" />
        <g v-if="label" :transform="`translate(0 ${-LABEL_GAP - LABEL_HEIGHT})`">
            <rect
                :class="ui('label')"
                :width="labelWidth + LABEL_PADDING * 2"
                :height="LABEL_HEIGHT"
                :rx="RADIUS"
                :fill-opacity="FILL_OPACITY"
            />
            <text ref="text" :class="ui('name')" :x="LABEL_PADDING" :y="LABEL_HEIGHT / 2" :font-size="FONT_SIZE">{{ label }}</text>
        </g>
    </g>
</template>
