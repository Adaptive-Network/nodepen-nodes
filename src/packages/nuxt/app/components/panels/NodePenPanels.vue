<script setup lang="ts">
import { computed } from 'vue'
import { store } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { ICONS } from '../../lib/icons'

export type NodePenPanelName = 'info' | 'controls' | 'library' | 'people'

/** What floats over the canvas, beside the nodes. */
defineProps<{ panels: readonly NodePenPanelName[]; runnable: boolean }>()
defineEmits<{ run: [] }>()
defineSlots<{ default?: () => unknown }>()

const { apply } = store.getState().dispatch

const isEditable = useIsEditable()
const sidebar = useNodesStore((state) => state.ui.sidebar)
const groupIds = useNodesStore((state) => state.registry.selection.groups)

// It explains the group that you select, and then goes back to how it was.
const isInfoOpen = computed({
    get: () => sidebar.value.isDocumentInfoOpen || groupIds.value.length > 0,
    set: (isOpen) => apply((state) => {
        state.ui.sidebar.isDocumentInfoOpen = isOpen

        if (!isOpen) {
            state.registry.selection.groups = []
        }
    }),
})

const areControlsOpen = computed({
    get: () => sidebar.value.isDocumentControlsOpen,
    set: (isOpen) => apply((state) => {
        state.ui.sidebar.isDocumentControlsOpen = isOpen
    }),
})

const ui = useNodePenUi('panels')
const sidebarUi = useNodePenUi('sidebar')
</script>

<template>
    <div :class="ui()">
        <div :class="ui('side')">
            <NodePenSidePanel v-if="panels.includes('info')" v-model:open="isInfoOpen" label="Info" :icon="ICONS.info">
                <NodePenInfo v-if="groupIds.length === 0" />
                <template v-else>
                    <p :class="sidebarUi('note')">{{ groupIds.length }} {{ groupIds.length === 1 ? 'group' : 'groups' }} selected</p>
                    <NodePenGroupInfo v-if="groupIds.length === 1" :id="groupIds[0]!" :key="groupIds[0]" />
                </template>
            </NodePenSidePanel>
            <NodePenSidePanel v-if="panels.includes('controls')" v-model:open="areControlsOpen" label="Script controls" :icon="ICONS.controls">
                <NodePenControls :runnable @run="$emit('run')" />
            </NodePenSidePanel>
            <slot />
        </div>
        <NodePenLibrary v-if="panels.includes('library') && isEditable" />
        <NodePenPeople v-if="panels.includes('people')" />
    </div>
</template>
