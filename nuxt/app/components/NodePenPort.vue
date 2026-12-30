<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS } from '@nodepen/nodes/core'
import type { DocumentNode, PortFlag, PortTemplate } from '@nodepen/nodes/core'
import { useNodePenUi } from '../composables/useNodePenUi'
import { useNodePort } from '../composables/useNodePort'
import { useNodesStore } from '../composables/useNodesStore'

const props = defineProps<{
    node: DocumentNode
    portId: string
    direction: 'input' | 'output'
    template: PortTemplate
    /** Always shows the short name and no type icon, whatever the preferences say. */
    plain?: boolean
}>()

const {
    NODE_INTERNAL_PADDING: PADDING,
    NODE_PORT_FLAG_SIZE: FLAG_SIZE,
    NODE_PORT_LABEL_FONT_SIZE: FONT_SIZE,
    NODE_PORT_LABEL_OFFSET: OFFSET,
    NODE_PORT_MINIMUM_WIDTH: WIDTH,
    NODE_PORT_RADIUS: RADIUS,
    NODE_PORT_TYPE_ICON_SIZE: ICON_SIZE,
} = DIMENSIONS

const FLAG_ICONS: Partial<Record<PortFlag, string>> = {
    flatten: 'M12 4.5v15m0 0l6.75-6.75M12 19.5l-6.75-6.75',
    graft: 'M12 19.5v-15m0 0l-6.75 6.75M12 4.5l6.75 6.75',
    simplify: 'M 18 12 H 12 L 6 6 M 12 12 L 6 18',
    reparameterize: 'M 19.5 12 A 7.5 7.5 0 1 1 4.5 12 A 7.5 7.5 0 1 1 19.5 12',
}

const preferences = useNodesStore((state) => state.ui.preferences)
const useFullName = computed(() => !props.plain && preferences.value.parameterLabels === 'fullname')
const showIcon = computed(() => !props.plain && !!preferences.value.parameterTypeIcons)

const anchor = computed(() => props.node.anchors[props.portId])
const configuration = computed(() => props.node.portConfigurations[props.portId])

const label = computed(
    () => configuration.value?.label ?? (useFullName.value ? props.template.name : props.template.nickName)
)

/** 1 when the label reads away from the port to the right, -1 to the left. */
const side = computed(() => (props.direction === 'input' ? 1 : -1))

/** Where the label starts. */
const labelX = computed(() => side.value * (OFFSET + (showIcon.value ? ICON_SIZE + PADDING : 0)))

const flags = computed(() => {
    const isInput = props.direction === 'input'

    return [...(configuration.value?.flags ?? [])].sort().map((flag, i) => ({
        flag,
        icon: FLAG_ICONS[flag],
        x: labelX.value + side.value * (label.value.length * 15 + (i + (isInput ? 0 : 1)) * (FLAG_SIZE + 3)) + (isInput ? 2 : 1),
    }))
})

const labelY = 1.5 + FONT_SIZE / 4

/** The invisible area that reacts to the pointer: the handle, the label and some space around them. */
const target = {
    x: props.direction === 'input' ? -RADIUS - 18 : -WIDTH,
    y: -RADIUS - FONT_SIZE,
    width: WIDTH + RADIUS + 18,
    height: (RADIUS + FONT_SIZE) * 2,
}

const listeners = useNodePort(() => ({
    nodeInstanceId: props.node.instanceId,
    portInstanceId: props.portId,
    direction: props.direction,
}))

const ui = useNodePenUi('port')
</script>

<template>
    <g
        v-if="anchor"
        :data-port-id="portId"
        :data-direction="direction"
        :transform="`translate(${anchor.dx} ${anchor.dy})`"
        v-on="listeners"
    >
        <circle :class="ui('handle')" :r="RADIUS" />
        <NodePenPortIcon
            v-if="showIcon"
            :type="template.typeName"
            :x="direction === 'input' ? OFFSET : -OFFSET - ICON_SIZE"
            :y="-ICON_SIZE / 2"
        />
        <text :class="ui('label')" :x="labelX" :y="labelY" :font-size="FONT_SIZE">{{ label }}</text>
        <g v-for="{ flag, icon, x } in flags" :key="flag" :data-flag="flag" :transform="`translate(${x} ${labelY - 15})`">
            <rect :class="ui('flag')" :width="FLAG_SIZE" :height="FLAG_SIZE" rx="2" />
            <path v-if="icon" :class="ui('flag-icon')" :d="icon" transform="translate(2 2) scale(0.5833)" />
        </g>
        <rect v-bind="target" fill="none" pointer-events="all" />
    </g>
</template>
