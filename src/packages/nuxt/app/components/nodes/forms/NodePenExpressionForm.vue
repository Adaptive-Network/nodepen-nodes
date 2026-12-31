<script setup lang="ts">
import { ref } from 'vue'
import type { DocumentNode, ExpressionConfig } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../../composables/useIsEditable'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { editNode } from '../../../lib/edit'

const props = defineProps<{ node: DocumentNode }>()
const emit = defineEmits<{ close: [] }>()

const isEditable = useIsEditable()
const expression = ref((props.node.nodeConfiguration as ExpressionConfig | undefined)?.expression ?? '')

const save = (): void => {
    editNode(props.node.instanceId, (node) => {
        node.nodeConfiguration = { ...(node.nodeConfiguration as ExpressionConfig), expression: expression.value }
    })
    emit('close')
}

const ui = useNodePenUi('field')
</script>

<template>
    <NodePenDialog
        label="Expression"
        :width="320"
        :disabled="!isEditable"
        initial-focus="input"
        @submit="save"
        @close="$emit('close')"
    >
        <!-- Enter saves here, so this is not a NodePenField. -->
        <input
            v-model="expression"
            :class="[ui(), ui('expression')]"
            :readonly="!isEditable"
            aria-label="Expression"
            autocomplete="off"
            spellcheck="false"
        >
    </NodePenDialog>
</template>
