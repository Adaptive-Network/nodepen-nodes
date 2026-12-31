<script setup lang="ts">
import { computed, onMounted, onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'
import { clamp, internalCallbacksRef, store } from '@adaptive-network/nodepen-core'
import { useIsEditable } from '../../composables/useIsEditable'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import { useNodesStore } from '../../composables/useNodesStore'
import { ICONS } from '../../lib/icons'

/** The 3D view: a small preview at the bottom, which opens to a panel over the canvas. */

const { apply, clearModelState, commitModelSelection } = store.getState().dispatch

const MIN_SHARE = 0.25

const popup = useNodesPopup()
const isEditable = useIsEditable()
const isGridVisible = useNodesStore((state) => state.geometry.showGrid)
const isPicking = useNodesStore((state) => state.ui.model.mode === 'select')
const pickedCount = useNodesStore(({ ui: { model } }) =>
    Object.values(model.selection).reduce((count, ids) => count + ids.length, 0)
)

const isOpen = shallowRef(false)
/** How much of the editor's width the open panel takes, from 0 to 1. */
const share = shallowRef(0.5)

// Picking needs room. Afterwards, everything goes back to how it was.
const isExpanded = computed(() => isOpen.value || isPicking.value)
const width = computed(() => (isPicking.value && !isOpen.value ? 1 : share.value))

/** The left edge of the panel, in the panel's own widths. The toolbar uses it to stay clear of the libraries. */
const offset = computed(() => (1 - width.value) / width.value)

const scene = useTemplateRef<HTMLDivElement>('scene')
const hasFailed = shallowRef(false)
let dispose: (() => void) | undefined
let isGone = false

onMounted(async () => {
    try {
        // Three.js is large, so it comes after the canvas.
        const { createModelViewer } = await import('@adaptive-network/nodepen-core/model')

        if (!isGone && scene.value) {
            dispose = createModelViewer(scene.value).dispose
        }
    } catch (error) {
        // Such as a browser without WebGL. The canvas still works.
        console.error('NodePen: could not start the 3D view.', error)
        hasFailed.value = true
    }
})

onScopeDispose(() => {
    isGone = true
    dispose?.()
})

const toggleGrid = (): void => apply((state) => {
    state.geometry.showGrid = !state.geometry.showGrid
})

const attachModels = (): void => store.getState().callbacks.onAttachModels?.(store.getState())

const setShare = (value: number): void => {
    share.value = clamp(value, MIN_SHARE, 1)
}

const resize = (e: PointerEvent): void => {
    const handle = e.currentTarget as HTMLElement

    if (!handle.hasPointerCapture(e.pointerId)) {
        return
    }

    const { left, width } = handle.closest('.np-model-area')!.getBoundingClientRect()
    setShare((left + width - e.clientX) / width)
}

const startResize = (e: PointerEvent): void => (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)

watch(isExpanded, () => {
    popup.value = null
})

const ui = useNodePenUi('model')
</script>

<template>
    <div v-if="!hasFailed" :class="ui('area')">
        <section
            :class="ui()"
            aria-label="3D model"
            :data-expanded="isExpanded || undefined"
            :style="{ 'width': isExpanded ? `${width * 100}%` : undefined, '--np-model-offset': offset }"
            @pointerdown="popup = null"
            @contextmenu.prevent
        >
            <div ref="scene" :class="ui('scene')" />

            <button
                v-if="!isExpanded"
                :class="ui('open')"
                type="button"
                aria-label="Show 3D model"
                title="Show 3D model"
                @click="isOpen = true"
            >
                <span :class="ui('button')"><NodePenIcon :path="ICONS.expand" /></span>
            </button>
            <template v-else>
                <div v-if="isPicking" :class="ui('prompt')" role="status">
                    <span>{{ pickedCount === 0 ? 'Click geometry to pick it' : `${pickedCount} picked` }}</span>
                    <button :class="ui('button')" type="button" aria-label="Cancel" title="Cancel" @click="clearModelState">
                        <NodePenIcon :path="ICONS.close" />
                    </button>
                    <button :class="ui('button')" type="button" aria-label="Save" title="Save" @click="commitModelSelection">
                        <NodePenIcon :path="ICONS.check" />
                    </button>
                </div>
                <div :class="ui('toolbar')">
                    <button
                        v-if="!isPicking"
                        :class="ui('button')"
                        type="button"
                        aria-label="Hide 3D model"
                        title="Hide 3D model"
                        @click="isOpen = false"
                    >
                        <NodePenIcon :path="ICONS.collapse" />
                    </button>
                    <button
                        :class="ui('button')"
                        type="button"
                        aria-label="Grid"
                        :aria-pressed="isGridVisible"
                        :title="isGridVisible ? 'Hide grid' : 'Show grid'"
                        @click="toggleGrid"
                    >
                        <NodePenIcon :path="ICONS.grid" :size="20" />
                    </button>
                    <button
                        :class="ui('button')"
                        type="button"
                        aria-label="Zoom to everything"
                        title="Zoom to everything"
                        @click="internalCallbacksRef.zoomToExtents?.()"
                    >
                        <NodePenIcon :path="ICONS.extents" />
                    </button>
                    <button
                        v-if="isEditable"
                        :class="ui('button')"
                        type="button"
                        aria-label="Attach models"
                        title="Attach models"
                        @click="attachModels"
                    >
                        <NodePenIcon :path="ICONS.upload" />
                    </button>
                </div>
                <div
                    v-if="!isPicking"
                    :class="ui('resize')"
                    role="separator"
                    tabindex="0"
                    aria-orientation="vertical"
                    aria-label="Width of the 3D model"
                    :aria-valuenow="Math.round(share * 100)"
                    :aria-valuemin="MIN_SHARE * 100"
                    aria-valuemax="100"
                    @pointerdown.left="startResize"
                    @pointermove="resize"
                    @keydown.left.prevent="setShare(share + 0.05)"
                    @keydown.right.prevent="setShare(share - 0.05)"
                />
            </template>
        </section>
    </div>
</template>
