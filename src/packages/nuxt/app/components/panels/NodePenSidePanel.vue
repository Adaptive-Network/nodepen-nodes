<script setup lang="ts">
import { useId } from 'vue'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { ICONS } from '../../lib/icons'

/** A round button that opens to a panel. Use it for your own panels too, in the editor's `panels` slot. */
defineProps<{
    label: string
    /** The `d` of an svg path in a 24 by 24 box. */
    icon: string
}>()

const isOpen = defineModel<boolean>('open', { default: false })

const id = useId()
const ui = useNodePenUi('sidebar')
</script>

<template>
    <section v-if="isOpen" :id :class="ui()" :aria-label="label">
        <header :class="ui('header')">
            <span :class="ui('icon')"><NodePenIcon :path="icon" /></span>
            <h2 :class="ui('title')">{{ label }}</h2>
            <button :class="ui('close')" type="button" aria-label="Close" title="Close" @click="isOpen = false">
                <NodePenIcon :path="ICONS.close" />
            </button>
        </header>
        <div :class="ui('content')"><slot /></div>
    </section>
    <button v-else :class="ui('button')" type="button" :aria-label="label" :title="label" :aria-expanded="false" @click="isOpen = true">
        <NodePenIcon :path="icon" />
    </button>
</template>
