<script setup lang="ts">
import { useNodePenUi } from '../../composables/useNodePenUi'

/** A text field. Enter leaves the field, so that it can tidy up what you typed, and doesn't save the form. */
const model = defineModel<string>({ required: true })

const ui = useNodePenUi('field')
</script>

<template>
    <input
        v-model="model"
        :class="ui()"
        autocomplete="off"
        spellcheck="false"
        @focus="($event.currentTarget as HTMLInputElement).select()"
        @keydown.enter.prevent="($event.currentTarget as HTMLInputElement).blur()"
    >
</template>
