<script setup lang="ts">
import { onScopeDispose, shallowRef, watch } from 'vue'
import { useNodePenUi } from '../../composables/useNodePenUi'

/** Small stars that come and go around an agent's pointer, faster while it works. */
const props = defineProps<{ isBusy: boolean }>()

const LIFETIME_MS = 1500
const AREA = 40

type Sparkle = { id: number; transform: string; size: number }

const sparkles = shallowRef<Sparkle[]>([])
let nextId = 0

const add = (): void => {
    const id = nextId++
    const [x, y] = [Math.random() * AREA - 8, Math.random() * AREA - 8]

    sparkles.value = [
        ...sparkles.value.filter((sparkle) => sparkle.id > id - 4),
        { id, transform: `translate(${x} ${y}) rotate(${Math.random() < 0.5 ? 0 : 45})`, size: 2 + Math.random() * 4 },
    ]
}

let timer: ReturnType<typeof setInterval>

watch(
    () => props.isBusy,
    (isBusy) => {
        clearInterval(timer)
        timer = setInterval(add, isBusy ? 700 : 2500)
    },
    { immediate: true }
)
onScopeDispose(() => clearInterval(timer))

const ui = useNodePenUi('presence')
</script>

<template>
    <g v-for="{ id, transform, size } in sparkles" :key="id" :transform>
        <path
            v-for="angle in [0, 90, 180, 270]"
            :key="angle"
            :class="ui('sparkle')"
            :d="`M0 0H${size}`"
            :transform="`rotate(${angle})`"
            :style="{ '--np-sparkle-size': size, 'animation-duration': `${LIFETIME_MS}ms` }"
        />
    </g>
</template>
