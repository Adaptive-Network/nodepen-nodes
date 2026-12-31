<script setup lang="ts">
import { computed } from 'vue'
import { PORT_TYPE_GLYPHS } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'

/** The hexagon that shows which type of value a port takes. */
const props = defineProps<{ type: string; x: number; y: number }>()

const glyph = computed(() => PORT_TYPE_GLYPHS[props.type])
const name = computed(() => props.type.charAt(0).toUpperCase() + props.type.slice(1))

const ui = useNodePenUi('port')
</script>

<template>
    <g :class="ui('icon')" :data-type="type" :transform="`translate(${x} ${y})`">
        <title>{{ name }}</title>
        <polygon :class="ui('icon-shape')" points="20,10 15,1.34 5,1.34 0,10 5,18.66 15,18.66" />
        <!-- Our own drawings, never text from the document. -->
        <!-- eslint-disable-next-line vue/no-v-html -->
        <g v-if="glyph" v-html="glyph" />
    </g>
</template>
