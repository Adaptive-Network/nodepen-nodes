<script setup lang="ts">
import { Dialog, DialogBackdrop, DialogClose, DialogContent } from '@ui-sdk/vue/dialog'
import type { DialogInitialFocus, DialogOpenChangeDetails } from '@ui-sdk/core/dialog'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { ICONS } from '../../lib/icons'

/** The frame around every form: what goes in the slot, then a cancel and a save button. */
withDefaults(defineProps<{ label: string; width?: number; disabled?: boolean; initialFocus?: DialogInitialFocus }>(), {
    width: 256,
    initialFocus: 'content',
})

const emit = defineEmits<{ submit: []; close: [] }>()

/** A single click can open a form. The second click of a double click should not close it again. */
const DOUBLE_CLICK_MS = 500
const openedAt = performance.now()

const onOpenChange = (isOpen: boolean, details: DialogOpenChangeDetails): void => {
    if (details.reason === 'outside-press' && performance.now() - openedAt < DOUBLE_CLICK_MS) {
        details.cancel()
    } else if (!isOpen) {
        emit('close')
    }
}

const ui = useNodePenUi('dialog')
</script>

<template>
    <Dialog :open="true" @open-change="onOpenChange">
        <DialogBackdrop :class="ui('backdrop')" />
        <DialogContent :class="ui()" :style="{ width: `${width}px` }" :aria-label="label" :initial-focus>
            <form @submit.prevent="disabled || $emit('submit')">
                <slot />
                <div :class="ui('footer')">
                    <slot name="footer" />
                    <DialogClose :class="ui('button')" aria-label="Cancel" title="Cancel">
                        <NodePenIcon :path="ICONS.close" />
                    </DialogClose>
                    <button :class="ui('button')" type="submit" :disabled aria-label="Save" title="Save">
                        <NodePenIcon :path="ICONS.check" />
                    </button>
                </div>
            </form>
        </DialogContent>
    </Dialog>
</template>
