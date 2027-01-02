<script setup lang="ts">
import { computed, ref } from 'vue'
import { Command, CommandInput, CommandItem, CommandList } from '@ui-sdk/vue/command'
import { Popover, PopoverContent } from '@ui-sdk/vue/popover'
import {
    addDocumentNode,
    createInstance,
    createShortcutInstance,
    expireSolution,
    isLocked,
    isTemplateVisible,
    store,
    tryMatchTextSearch,
} from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useOpenOnMount } from '../../composables/useOpenOnMount'
import type { NodesPopup } from '../../composables/useNodesPopup'
import { useNodesStore } from '../../composables/useNodesStore'
import { fromCentre, toWorld } from '../../lib/canvas'
import { ICONS } from '../../lib/icons'
import { describeShortcut, searchTemplates } from '../../lib/search'

/** The box that adds a node where you double-clicked. */
const props = defineProps<{ popup: NodesPopup & { type: 'search' } }>()
const emit = defineEmits<{ close: [popup: NodesPopup] }>()

const WIDTH = 300
const INPUT_HEIGHT = 40

// The canvas can move while the box is open, so remember the place in the document.
const position = toWorld(fromCentre({ clientX: props.popup.x, clientY: props.popup.y }))

const library = useNodesStore((state) => state.templates)
const language = useNodesStore((state) => state.document.meta?.language)
const templates = computed(() => Object.values(library.value).filter(isTemplateVisible))

const query = ref('')

const options = computed(() => {
    const text = query.value.trim()

    if (!text) {
        return []
    }

    const match = tryMatchTextSearch(text, language.value)

    if (match) {
        const template = library.value[match.templateId]

        return template ? [{ template, details: describeShortcut(match), match }] : []
    }

    return searchTemplates(templates.value, text).map((template) => ({
        template,
        details: `${template.category} - ${template.subcategory}`,
        match: null,
    }))
})

const add = (id: string): void => {
    const option = options.value.find(({ template }) => template.guid === id)

    if (!option) {
        return
    }

    const { template, match } = option
    const state = store.getState()

    emit('close', props.popup)

    if (isLocked(id)) {
        state.callbacks.onSelectLockedTemplate?.(state, { templateId: id })
        return
    }

    const { preferences } = state.ui
    const node = match ? createShortcutInstance(match, template, preferences) : createInstance(template, preferences)

    node.position = {
        x: position.x - node.dimensions.width / 2,
        y: position.y - node.dimensions.height / 2,
    }

    state.dispatch.apply((state) => {
        addDocumentNode(state, node)
        expireSolution(state)
    })
    state.callbacks.onAddNode?.(store.getState(), { nodeInstanceId: node.instanceId, via: 'search' })
}

const isOpen = useOpenOnMount()
const ui = useNodePenUi('search')
</script>

<template>
    <Popover :open="isOpen" @update:open="$event || $emit('close', popup)">
        <PopoverContent
            :class="ui()"
            :style="{ width: `${WIDTH}px` }"
            :anchor="{ x: popup.x, y: popup.y }"
            side="bottom"
            align="center"
            :side-offset="-INPUT_HEIGHT / 2 - 2"
            aria-label="Add a node"
            initial-focus="input"
        >
            <!-- The results are already filtered and in order. -->
            <Command v-model:query="query" :filter="false" auto-highlight @action="add">
                <CommandInput :class="ui('input')" placeholder="Search for a component..." aria-label="Search for a component" />
                <CommandList :class="ui('list')">
                    <CommandItem v-for="{ template, details } in options" :key="template.guid" :class="ui('option')" :value="template.guid">
                        <span :class="ui('icon')"><NodePenTemplateIcon :template /></span>
                        <span :class="ui('text')">
                            <span :class="ui('name')">{{ template.name }}</span>
                            <span :class="ui('details')">{{ details }}</span>
                        </span>
                        <NodePenIcon v-if="template.isLocked" :path="ICONS.lock" :size="12" />
                    </CommandItem>
                </CommandList>
            </Command>
        </PopoverContent>
    </Popover>
</template>
