<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { modelUrl } from './model'
import { createNodeTypes, createSolution, templates } from './nodeTypes'
import { usePeople } from './people'
import { createSample } from './sample'
import { useHistory } from './useHistory'

const theme = ref<'default' | 'dark' | 'custom'>('default')
const icons = ref(false)
const example = ref<'sample' | 'large' | 'node types'>('sample')

const editable = ref(true)

// Only the browser draws nodes, so the random ids in a sample never have to match the server's.
const createDocument = () => {
    if (example.value === 'node types') return createNodeTypes()
    return example.value === 'large' ? createSample(25, 20) : createSample(4, 3)
}

const { document, save, reset, undo, redo } = useHistory(createDocument())
watch(example, () => reset(createDocument()), { flush: 'sync' })

// Your app would send the document to its compute server here. This only shows some messages.
const solution = computed(() =>
    example.value === 'node types' ? { ...createSolution(document.value), solutionModelUrl: modelUrl } : null
)

const runs = ref(0)
const notes = ref(0)
const showPeople = ref(false)
const showNotes = ref(false)
const noteIds = computed(() => Object.keys(document.value.nodes).slice(0, 3))
const people = usePeople(() => document.value)

useHead({ htmlAttrs: { class: () => (theme.value === 'dark' ? 'np-theme-dark' : '') } })
</script>

<template>
    <main :class="{ custom: theme === 'custom' }">
        <NodePenEditor
            :key="example"
            :document
            :templates
            :solution
            :editable
            :presence="showPeople ? people : undefined"
            :preferences="{ componentLabels: icons ? 'icons' : 'names' }"
            @update:document="save"
            @undo="undo"
            @redo="redo"
            @run="runs++"
        >
            <template #overlay>
                <template v-if="showNotes">
                    <NodePenNodeAnchor v-for="(id, i) in noteIds" :key="id" :node-id="id">
                        <button class="note" type="button" @click="notes++">{{ i + 1 }}</button>
                    </NodePenNodeAnchor>
                </template>
            </template>
        </NodePenEditor>
        <form>
            <label>
                Theme
                <select v-model="theme" name="theme">
                    <option>default</option>
                    <option>dark</option>
                    <option>custom</option>
                </select>
            </label>
            <label>
                Document
                <select v-model="example" name="document">
                    <option>sample</option>
                    <option>large</option>
                    <option>node types</option>
                </select>
            </label>
            <label><input v-model="icons" type="checkbox"> Icons</label>
            <label><input v-model="editable" type="checkbox" name="editable"> Editable</label>
            <label><input v-model="showPeople" type="checkbox" name="people"> Other people</label>
            <label><input v-model="showNotes" type="checkbox" name="notes"> Notes</label>
            <span v-if="notes > 0">Pressed {{ notes }} notes</span>
            <span v-if="runs > 0">Launched {{ runs }} times</span>
            <span>Drag with the right button to pan, scroll to zoom</span>
        </form>
    </main>
</template>

<style>
body {
    margin: 0;
}

main {
    height: 100vh;
}

form {
    position: fixed;
    top: 16px;
    left: 340px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    box-sizing: border-box;
    max-width: calc(100vw - 540px);
    padding: 8px 12px;
    border-radius: 6px;
    background: var(--np-surface);
    color: var(--np-ink);
    font-family: var(--np-font-sans);
}

.note {
    width: 24px;
    height: 24px;
    border: 2px solid var(--np-ink);
    border-radius: 12px;
    background: var(--np-warn);
    color: var(--np-ink);
}

/* All a custom theme takes: change the base colours, then single out a part if you want to. */
.custom {
    --np-ink: #312e81;
    --np-canvas: #eef2ff;
    --np-grid-stroke: #c7d2fe;
    --np-node-fill: #fde68a;
    --np-wire-stroke: #db2777;
}
</style>
