<script setup lang="ts">
import type { NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodePlacement } from '../../composables/useNodePlacement'
import { ICONS } from '../../lib/icons'

const props = defineProps<{ template: NodeTemplate }>()

const listeners = useNodePlacement(() => props.template)
const ui = useNodePenUi('library')
</script>

<template>
    <!-- The tooltip finds the component by this id. -->
    <button
        :class="ui('item')"
        type="button"
        draggable="false"
        :data-template-id="template.guid"
        :aria-label="template.isLocked ? `${template.name} (locked)` : template.name"
        v-on="listeners"
        @dragstart.prevent
    >
        <NodePenTemplateIcon :template />
        <span :class="ui('name')">{{ template.name }}</span>
        <NodePenIcon v-if="template.isLocked" :class="ui('lock')" :path="ICONS.lock" :size="12" />
    </button>
</template>
