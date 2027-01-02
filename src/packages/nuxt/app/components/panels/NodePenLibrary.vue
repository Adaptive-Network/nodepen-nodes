<script setup lang="ts">
import { computed, onMounted, onScopeDispose, reactive, ref, useTemplateRef, watch } from 'vue'
import { areNodesInView, commitCameraAnchor, revealNodes, store } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { ICONS } from '../../lib/icons'
import { getLibraries } from '../../lib/library'

// @lat: [[nuxt-layer#Side panels#Components]]
/** The sidebar with every component that you can add, by library. It collapses to a button. */
const { apply } = store.getState().dispatch

/** From this width, the canvas has room for the sidebar. */
const MIN_WIDTH = 720
/** Up to this many components, every library starts open. */
const FEW = 40

// An editor that is only locked for a while keeps the sidebar, so that nothing jumps.
const isEditable = useIsEditable()
const wasEditable = ref(false)
watch(isEditable, (is) => {
    wasEditable.value ||= is
}, { immediate: true })

const width = useNodesStore((state) => state.camera.viewport.width)
/** What the user chose, or else whether there is room. */
const chosen = ref<boolean | null>(null)
/** The canvas knows its width once it is mounted, which is before this is. */
const isMounted = ref(false)
onMounted(() => {
    isMounted.value = true
})
const isOpen = computed(() => isMounted.value && wasEditable.value && (chosen.value ?? width.value >= MIN_WIDTH))

const query = ref('')
const templates = useNodesStore((state) => state.templates)
const libraries = computed(() => getLibraries(Object.values(templates.value), query.value))

const toggled = reactive(new Map<string, boolean>())
const isExpanded = (name: string): boolean =>
    query.value.trim() !== '' || (toggled.get(name) ?? Object.keys(templates.value).length <= FEW)

/** Someone drags a component, which is under the sidebar at first. */
const isPlacing = useNodesStore((state) => state.layout.nodePlacement.isActive)

const root = useTemplateRef<HTMLElement>('root')

const setInset = (inset: number): void => {
    const moved = inset - store.getState().ui.sidebar.inset

    if (moved !== 0) {
        apply((state) => {
            const nodeIds = Object.keys(state.document.nodes)
            const wasInView = areNodesInView(state, nodeIds)

            state.ui.sidebar.inset = inset
            // The nodes move along with the edge of the sidebar, so that it never opens over them.
            state.camera.position.x -= moved / state.camera.zoom
            commitCameraAnchor(state)

            // On a narrow canvas, that pushes them out at the other side.
            if (wasInView) {
                revealNodes(state, nodeIds)
            }
        })
    }
}

// Measured, because a theme can set the width, and a phone has no room for it at all.
watch([isOpen, root], () => setInset(root.value?.offsetWidth ?? 0), { flush: 'post', immediate: true })
onScopeDispose(() => setInset(0))

const ui = useNodePenUi('library')
const sidebarUi = useNodePenUi('sidebar')
</script>

<template>
    <section
        v-if="isOpen"
        ref="root"
        :class="[sidebarUi(), ui()]"
        aria-label="Components"
        :inert="!isEditable"
        :data-placing="isPlacing || undefined"
    >
        <header :class="sidebarUi('header')">
            <h2 :class="sidebarUi('title')">Components</h2>
            <button
                :class="sidebarUi('close')"
                type="button"
                data-library
                aria-label="Hide components"
                title="Hide components"
                aria-expanded="true"
                @click="chosen = false"
            >
                <NodePenIcon :path="ICONS.back" :size="16" />
            </button>
        </header>
        <div :class="ui('search')">
            <NodePenIcon :path="ICONS.search" :size="14" />
            <input v-model="query" :class="sidebarUi('field')" placeholder="Find a component" aria-label="Find a component" @keydown.esc="query = ''">
            <button v-if="query" :class="sidebarUi('tool')" type="button" data-library-clear aria-label="Clear" title="Clear" @click="query = ''">
                <NodePenIcon :path="ICONS.close" :size="12" />
            </button>
        </div>
        <div :class="ui('list')">
            <section v-for="library in libraries" :key="library.name">
                <h3 :class="ui('heading')">
                    <button
                        :class="ui('toggle')"
                        type="button"
                        :data-category="library.name"
                        :aria-expanded="isExpanded(library.name)"
                        @click="toggled.set(library.name, !isExpanded(library.name))"
                    >
                        <NodePenIcon :class="ui('chevron')" :path="ICONS.down" :size="12" />
                        <span :class="ui('name')">{{ library.name }}</span>
                        <span :class="ui('count')">{{ library.count }}</span>
                    </button>
                </h3>
                <template v-if="isExpanded(library.name)">
                    <div v-for="{ name, templates: items } in library.sections" :key="name" role="group" :aria-label="name">
                        <p :class="ui('section')" aria-hidden="true">{{ name }}</p>
                        <NodePenLibraryItem v-for="template in items" :key="template.guid" :template />
                    </div>
                </template>
            </section>
            <p v-if="libraries.length === 0" :class="sidebarUi('empty')">{{ query ? 'Nothing found.' : 'No components.' }}</p>
        </div>
    </section>
    <button
        v-else-if="wasEditable"
        :class="[sidebarUi('button'), ui('button')]"
        type="button"
        data-library
        aria-label="Components"
        title="Components"
        aria-expanded="false"
        :disabled="!isEditable"
        @click="chosen = true"
    >
        <NodePenIcon :path="ICONS.components" :size="22" />
    </button>
</template>
