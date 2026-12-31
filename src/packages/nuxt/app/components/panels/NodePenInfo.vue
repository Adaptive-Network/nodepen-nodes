<script setup lang="ts">
import { saveDocument, store } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'

/** The name and description of the document. */
const MAX_DESCRIPTION_LENGTH = 2000

const isEditable = useIsEditable()
const name = useNodesStore((state) => state.document.meta?.name ?? '')
const description = useNodesStore((state) => state.document.meta?.description ?? '')

const save = (change: { name?: string; description?: string }): void => store.getState().dispatch.apply((state) => {
    state.document.meta = { ...state.document.meta, ...change }
    saveDocument(state)
})

const ui = useNodePenUi('sidebar')
</script>

<template>
    <NodePenDraftField :value="name" :disabled="!isEditable" placeholder="Name" aria-label="Name" @save="save({ name: $event })" />
    <NodePenDraftField
        :class="ui('description')"
        :value="description"
        :disabled="!isEditable"
        multiline
        :maxlength="MAX_DESCRIPTION_LENGTH"
        :placeholder="isEditable ? 'Script description' : 'No description'"
        aria-label="Description"
        @save="save({ description: $event })"
    />
</template>
