<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { getValueListConfig } from '@adaptive-network/nodepen-core'
import type { DocumentNode, ValueListConfig } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { editNode } from '../../../lib/edit'
import { ICONS } from '../../../lib/icons'

const props = defineProps<{ node: DocumentNode }>()
const emit = defineEmits<{ close: [] }>()

let nextKey = 0

const rows = ref(
    getValueListConfig(props.node).items.map(({ name, isSelected }) => ({ key: nextKey++, name, isSelected }))
)

const list = useTemplateRef<HTMLDivElement>('list')

const add = async (): Promise<void> => {
    rows.value.push({ key: nextKey++, name: '', isSelected: false })
    await nextTick()
    list.value?.lastElementChild?.querySelector('input')?.focus()
}

const save = (): void => {
    const items = rows.value
        .map(({ name, isSelected }) => ({ name: name.trim(), isSelected }))
        .filter(({ name }) => name)

    // Keep the same item selected, or take the first when it is gone.
    const selected = Math.max(0, items.findIndex(({ isSelected }) => isSelected))

    editNode(props.node.instanceId, ({ nodeConfiguration }) => {
        if (nodeConfiguration) {
            ;(nodeConfiguration as ValueListConfig).items = items.map(({ name }, i) => ({
                name,
                expression: `"${name.replace(/"/g, '\\"')}"`,
                isSelected: i === selected,
            }))
        }
    })
    emit('close')
}

const ui = useNodePenUi('dialog')
const fieldUi = useNodePenUi('field')
</script>

<template>
    <NodePenDialog label="List options" @submit="save" @close="$emit('close')">
        <div :class="ui('section')">
            <div ref="list" :class="ui('list')">
                <div v-for="(row, i) in rows" :key="row.key" :class="ui('row')">
                    <NodePenField v-model="row.name" placeholder="Option name..." :aria-label="`Option ${i + 1}`" />
                    <button :class="fieldUi('remove')" type="button" :aria-label="`Remove option ${i + 1}`" @click="rows.splice(i, 1)">
                        <NodePenIcon :path="ICONS.close" />
                    </button>
                </div>
            </div>
            <button :class="fieldUi('add')" type="button" aria-label="Add option" @click="add">
                <NodePenIcon :path="ICONS.plus" />
            </button>
        </div>
    </NodePenDialog>
</template>
