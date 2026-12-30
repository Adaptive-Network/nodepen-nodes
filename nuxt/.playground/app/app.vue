<script setup lang="ts">
import { ref } from 'vue'
import type { NodeTemplate } from '@nodepen/nodes/core'
import { doc } from '../../../dev/document'
import templates from '../../../dev/templates.json'

const theme = ref<'default' | 'dark' | 'custom'>('default')

useHead({ htmlAttrs: { class: () => (theme.value === 'dark' ? 'np-theme-dark' : '') } })
</script>

<template>
    <main :class="{ custom: theme === 'custom' }">
        <NodePenEditor :document="doc" :templates="(templates as unknown as NodeTemplate[])" />
        <label>
            Theme
            <select v-model="theme">
                <option>default</option>
                <option>dark</option>
                <option>custom</option>
            </select>
        </label>
    </main>
</template>

<style>
body {
    margin: 0;
}

main {
    height: 100vh;
}

label {
    position: fixed;
    top: 16px;
    left: 16px;
    color: var(--np-ink);
    font-family: var(--np-font-sans);
}

/* All a custom theme takes: change the base colours, then single out a part if you want to. */
.custom {
    --np-ink: #312e81;
    --np-canvas: #eef2ff;
    --np-node-fill: #fde68a;
}
</style>
