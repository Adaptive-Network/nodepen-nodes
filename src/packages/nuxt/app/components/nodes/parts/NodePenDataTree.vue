<script setup lang="ts">
import { computed } from 'vue'
import type { DataTree } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../../composables/useNodePenUi'

/** A table of every value in a data tree, with the path of each branch in front of its first value. */
const props = defineProps<{ data: DataTree }>()

const branches = computed(() => [...props.data.branches].sort((a, b) => a.order - b.order))

const ui = useNodePenUi('tree')
</script>

<template>
    <div :class="ui()">
        <template v-for="branch in branches" :key="branch.path">
            <div v-for="(value, i) in branch.values" :key="i" :class="ui('row')">
                <div :class="ui('path')" :data-first="i === 0 || undefined">
                    <span v-if="i === 0">{{ branch.path }}</span>
                </div>
                <div :class="ui('index')">{{ value.order }}</div>
                <div :class="ui('value')">{{ value.description }}</div>
            </div>
        </template>
    </div>
</template>
