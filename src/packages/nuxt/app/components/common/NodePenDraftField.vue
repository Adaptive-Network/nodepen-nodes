<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useNodePenUi } from '../../composables/useNodePenUi'

/** Text that is saved when you leave it. Enter does that too, and Escape puts the old text back. */
const props = defineProps<{ value: string; multiline?: boolean; disabled?: boolean }>()
const emit = defineEmits<{ save: [value: string] }>()

const draft = ref(props.value)

watch(
    () => props.value,
    (value) => {
        draft.value = value
    }
)

const save = (): void => {
    if (draft.value !== props.value) {
        emit('save', draft.value)
        // Whatever was wrong with it, the saved value is what counts.
        draft.value = props.value
    }
}

const onKeydown = (e: KeyboardEvent): void => {
    const field = e.currentTarget as HTMLElement

    if (e.key === 'Escape') {
        draft.value = props.value
        field.blur()
    } else if (e.key === 'Enter' && !props.multiline && !e.isComposing) {
        field.blur()
    }
}

// A panel can close while you type in it.
onBeforeUnmount(save)

const ui = useNodePenUi('sidebar')
</script>

<template>
    <component
        :is="multiline ? 'textarea' : 'input'"
        :class="ui('field')"
        :value="draft"
        :disabled
        autocomplete="off"
        @input="draft = ($event.target as HTMLInputElement).value"
        @focus="multiline || ($event.target as HTMLInputElement).select()"
        @blur="save"
        @keydown="onKeydown"
    />
</template>
