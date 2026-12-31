<script setup lang="ts">
import { computed } from 'vue'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { ICONS } from '../../lib/icons'

/** Who else has the document open. */
const MAX = 3

const sessions = useNodesStore(({ presence }) => presence.sessions)
const ownId = useNodesStore(({ presence }) => presence.sessionId)

const people = computed(() => Object.entries(sessions.value).filter(([id]) => id !== ownId.value))
const others = computed(() => people.value.slice(MAX).map(([, { name }]) => name).join(', '))

const ui = useNodePenUi('people')
</script>

<template>
    <ul v-if="people.length > 0" :class="ui()" aria-label="People here">
        <li
            v-for="[id, { name, color, kind }] in people.slice(0, MAX)"
            :key="id"
            :class="ui('person')"
            :title="name"
            :style="{ '--np-presence-color': color }"
        >
            <NodePenIcon v-if="kind === 'agent'" :path="ICONS.agent" />
            <span v-else aria-hidden="true">{{ name.charAt(0).toUpperCase() || '?' }}</span>
            <span :class="ui('name')">{{ name }}</span>
        </li>
        <li v-if="others" :class="ui('more')" :title="others">+{{ people.length - MAX }}</li>
    </ul>
</template>
