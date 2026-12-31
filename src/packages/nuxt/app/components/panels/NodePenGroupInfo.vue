<script setup lang="ts">
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { editGroup } from '../../lib/edit'

/** The name and description of a group. Give it a key, so that an unfinished text stays with its own group. */
const props = defineProps<{ id: string }>()

const isEditable = useIsEditable()
const group = useNodesStore((state) => state.document.groups[props.id])

const save = (change: { label?: string; description?: string }): void =>
    editGroup(props.id, (group) => Object.assign(group, change))

const ui = useNodePenUi('sidebar')
</script>

<template>
    <NodePenDraftField
        :value="group?.label ?? ''"
        :disabled="!isEditable"
        placeholder="Name"
        aria-label="Name"
        @save="save({ label: $event })"
    />
    <NodePenDraftField
        :class="ui('description')"
        :value="group?.description ?? ''"
        :disabled="!isEditable"
        multiline
        :placeholder="isEditable ? 'Description' : 'No description'"
        aria-label="Description"
        @save="save({ description: $event })"
    />
</template>
