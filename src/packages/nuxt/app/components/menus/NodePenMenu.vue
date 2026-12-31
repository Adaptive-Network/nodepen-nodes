<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { createMenuController, Menu, MenuContent } from '@ui-sdk/vue/menu'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import type { NodesPopup } from '../../composables/useNodesPopup'
import { useNodesStore } from '../../composables/useNodesStore'
import { getMenuEntries } from '../../lib/menuEntries'

const props = defineProps<{ popup: NodesPopup & { type: 'menu' } }>()
const emit = defineEmits<{ close: [popup: NodesPopup] }>()

const current = useNodesPopup()
const document = useNodesStore((state) => state.document)

const entries = computed(() => {
    // The entries read the store themselves. This makes them follow the document.
    void document.value

    const { target, x, y } = props.popup

    return getMenuEntries(target, (popup) => {
        current.value = popup.type === 'text' ? { ...popup, x, y } : popup
    })
})

watch(entries, (value) => value || emit('close', props.popup), { immediate: true })

const controller = createMenuController()

// There is no button that opens this menu, so ask for the focus. Then the arrow keys work at once.
onMounted(() => controller.open({ focus: 'popup' }))

const ui = useNodePenUi('menu')
</script>

<template>
    <!-- Not modal, so that a press on the canvas closes the menu and still does what it always does. -->
    <Menu v-if="entries" :controller :modal="false" @update:open="$event || $emit('close', popup)">
        <MenuContent
            :class="ui()"
            :anchor="{ x: popup.x, y: popup.y }"
            side="bottom"
            align="start"
            :side-offset="0"
            aria-label="Actions"
            @contextmenu.prevent
        >
            <NodePenMenuEntries :entries />
        </MenuContent>
    </Menu>
</template>
