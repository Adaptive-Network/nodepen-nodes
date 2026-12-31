<script setup lang="ts">
import { ref } from 'vue'
import type { DocumentNode, GraphMapperConfig } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { parseDomain, toText } from '../../../lib/domain'
import { editNode } from '../../../lib/edit'

const props = defineProps<{ node: DocumentNode }>()
const emit = defineEmits<{ close: [] }>()

const { domain } = props.node.nodeConfiguration as GraphMapperConfig
const source = ref(toText(domain.source))
const target = ref(toText(domain.target))

const save = (): void => {
    editNode(props.node.instanceId, ({ nodeConfiguration }) => {
        ;(nodeConfiguration as GraphMapperConfig).domain = {
            source: parseDomain(source.value, domain.source),
            target: parseDomain(target.value, domain.target),
        }
    })
    emit('close')
}

const ui = useNodePenUi('dialog')
</script>

<template>
    <NodePenDialog label="Graph range" :width="320" @submit="save" @close="$emit('close')">
        <div :class="ui('section')">
            <NodePenDomainFields v-model="source" label="Source" :fallback="domain.source" />
            <NodePenDomainFields v-model="target" label="Target" :fallback="domain.target" />
        </div>
    </NodePenDialog>
</template>
