<script setup lang="ts">
import { computed, ref } from 'vue'
import { store } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import { useNodesStore } from '../../composables/useNodesStore'
import { ICONS } from '../../lib/icons'
import { getComponentLibrary, getParameterLibrary } from '../../lib/library'

/** The two buttons with every component and parameter that you can add. */
const { apply, clearInterface } = store.getState().dispatch

const popup = useNodesPopup()

const open = useNodesStore(({ ui: { sidebar } }) => {
    if (sidebar.isComponentLibraryOpen) {
        return 'components'
    }

    return sidebar.isParameterLibraryOpen ? 'parameters' : null
})

const toggle = (library: 'components' | 'parameters'): void => {
    const isOpen = open.value === library

    popup.value = null
    clearInterface()
    apply(({ ui: { sidebar } }) => {
        sidebar.isComponentLibraryOpen = !isOpen && library === 'components'
        sidebar.isParameterLibraryOpen = !isOpen && library === 'parameters'
    })
}

const templates = useNodesStore((state) => state.templates)
const components = computed(() => getComponentLibrary(Object.values(templates.value)))
const parameters = computed(() => getParameterLibrary(Object.values(templates.value)))

// What you chose, or else the first one. The templates can change, or arrive later.
const chosenCategory = ref('')
const category = computed(() =>
    components.value.has(chosenCategory.value) ? chosenCategory.value : components.value.keys().next().value
)
const sections = computed(() => components.value.get(category.value ?? '') ?? [])

const chosenSection = ref('')
const section = computed(() => sections.value.find(({ name }) => name === chosenSection.value) ?? sections.value[0])

const ui = useNodePenUi('library')
const sidebarUi = useNodePenUi('sidebar')
</script>

<template>
    <div v-if="open" :class="[sidebarUi(), ui()]" role="group" :aria-label="open === 'components' ? 'Components' : 'Parameters'">
        <template v-if="open === 'components'">
            <div :class="ui('tabs')">
                <button
                    v-for="name in components.keys()"
                    :key="name"
                    :class="ui('tab')"
                    type="button"
                    :data-category="name"
                    :aria-pressed="name === category"
                    @click="chosenCategory = name"
                >
                    {{ name }}
                </button>
            </div>
            <div :class="ui('tabs')">
                <button
                    v-for="{ name } in sections"
                    :key="name"
                    :class="ui('tab')"
                    type="button"
                    :data-section="name"
                    :aria-pressed="name === section?.name"
                    @click="chosenSection = name"
                >
                    {{ name }}
                </button>
            </div>
            <div :class="ui('items')">
                <NodePenLibraryItem v-for="template in section?.templates" :key="template.guid" :template />
            </div>
            <p v-if="!section" :class="sidebarUi('empty')">No components.</p>
        </template>
        <template v-else>
            <template v-for="{ name, templates: items } in parameters" :key="name">
                <h3 :class="ui('heading')">{{ name }}</h3>
                <div :class="ui('items')">
                    <NodePenLibraryItem v-for="template in items" :key="template.guid" :template />
                </div>
            </template>
            <p v-if="parameters.length === 0" :class="sidebarUi('empty')">No parameters.</p>
        </template>
    </div>
    <div :class="ui('buttons')">
        <button
            :class="sidebarUi('button')"
            type="button"
            data-library="components"
            aria-label="Components"
            title="Components"
            :aria-expanded="open === 'components'"
            @click="toggle('components')"
        >
            <NodePenIcon :path="ICONS.components" :size="22" />
        </button>
        <button
            :class="sidebarUi('button')"
            type="button"
            data-library="parameters"
            aria-label="Parameters"
            title="Parameters"
            :aria-expanded="open === 'parameters'"
            @click="toggle('parameters')"
        >
            <NodePenIcon :path="ICONS.parameters" :size="20" />
        </button>
    </div>
</template>
