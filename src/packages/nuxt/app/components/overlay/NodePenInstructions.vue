<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, watch } from 'vue'
import {
    areNodesInView,
    createInstance,
    findInstructionNodes,
    findInstructionPort,
    findInstructionWire,
    followInstruction,
    getInstructionNames,
    getInstructionNodes,
    getInstructionText,
    getNextInstruction,
    getWirePath,
    isInstructionDone,
    revealNodes,
    store,
} from '@adaptive-network/nodepen-core'
import type { DocumentNode, Instruction, NodePortReference } from '@adaptive-network/nodepen-core'
import { useInstructionGesture } from '../../composables/useInstructionGesture'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesStore } from '../../composables/useNodesStore'
import { toScreen, toWorld } from '../../lib/canvas'
import type { Point } from '../../lib/canvas'
import { getFreePlace } from '../../lib/freePlace'
import { ICONS } from '../../lib/icons'

// @lat: [[nuxt-layer#Instructions]]
/**
 * Shows someone what to do, one instruction at a time, for the `overlay` slot of the editor. A pointer demonstrates it
 * until they have done it themselves, and then the next one comes. "Next" does it for them, so that its result is there
 * for the instructions after it.
 */
const props = withDefaults(
    defineProps<{
        instructions: readonly Instruction[]
        /** The nodes that the script started with. What someone adds is told apart by these. */
        initialNodeIds?: readonly string[]
        /** Which instruction to begin with, such as the last one of `progress`. Without it, the first one to do. */
        startAt?: number
    }>(),
    { initialNodeIds: () => [], startAt: undefined }
)

const emit = defineEmits<{
    /** Another instruction is up. Keep it for `startAt` if you take this component away and bring it back. */
    progress: [index: number]
    /** The last instruction was done, by the user or with "Next". */
    finish: []
    /** The user wants them out of the way. */
    close: []
}>()

const nodes = useNodesStore((state) => state.document.nodes)
const templates = useNodesStore((state) => state.templates)
const camera = useNodesStore((state) => state.camera)

const found = computed(() => findInstructionNodes(props.instructions, nodes.value, props.initialNodeIds))

const index = ref(props.startAt ?? getNextInstruction(props.instructions, nodes.value, props.initialNodeIds))

// Someone who comes back after doing them all doesn't need to hear that again.
if (props.startAt === undefined && index.value >= props.instructions.length) {
    emit('close')
}

const current = computed(() => props.instructions[index.value])
/** Without one of its nodes, such as after undoing the instruction that added it, there is nothing to show. */
const missing = computed(() => current.value && getInstructionNodes(current.value).find(({ id }) => !found.value.has(id)))

const next = (): void => {
    index.value++
    emit('progress', index.value)

    if (!current.value) {
        emit('finish')
    }
}

watch([current, nodes], () => {
    while (current.value && isInstructionDone(current.value, nodes.value, found.value)) {
        next()
    }
}, { immediate: true })

/** A click leaves nothing in the document, so it is done as soon as it happens. */
const onPress = ({ target }: PointerEvent): void => {
    if (current.value?.type !== 'click' || !(target instanceof Element)) {
        return
    }

    const { node: { id }, port } = current.value
    const node = found.value.get(id)
    const isCanvas = !!store.getState().registry.canvasRoot.current?.contains(target)
    const isNode = isCanvas && target.closest('[data-node-id]')?.getAttribute('data-node-id') === node?.instanceId
    const portId = target.closest('[data-port-id]')?.getAttribute('data-port-id')

    if (node && isNode && (!port || portId === findInstructionPort(node, port))) {
        next()
    }
}

/** This can be there before the canvas around it, which only knows its size after the first frame. */
const isReady = ref(false)
const abort = new AbortController()

onMounted(() => {
    // On the window, because the canvas is mounted after what is in it.
    window.addEventListener('pointerdown', onPress, { capture: true, signal: abort.signal })
    requestAnimationFrame(() => requestAnimationFrame(() => {
        isReady.value = !abort.signal.aborted
    }))
})
onScopeDispose(() => abort.abort())

const { apply } = store.getState().dispatch

/** How much of the canvas the card covers, in pixels. */
const CARD_HEIGHT = 90

const getSize = ({ node: { templateId } }: Extract<Instruction, { type: 'add' }>): DocumentNode['dimensions'] | null => {
    const template = templates.value[templateId]

    return template ? createInstance(template, store.getState().ui.preferences).dimensions : null
}

// Brings what the instruction is about into view, once. Before the gesture starts, which depends on where that is.
watch([current, isReady], ([instruction]) => {
    if (!isReady.value || !instruction) {
        return
    }

    if (instruction.type === 'add') {
        const size = getSize(instruction)

        if (size && instruction.position) {
            const place = { ...instruction.position, ...size }
            // When the whole script is in view, that stays so.
            const all = Object.keys(nodes.value)
            const ids = areNodesInView(store.getState(), all) ? all : [...found.value.values()].map(({ instanceId }) => instanceId)
            apply((state) => revealNodes(state, ids, CARD_HEIGHT, place))
        }
    } else {
        const ids = getInstructionNodes(instruction).flatMap(({ id }) => found.value.get(id)?.instanceId ?? [])
        apply((state) => revealNodes(state, ids, CARD_HEIGHT))
    }
})

const { scene, ghost } = useInstructionGesture(
    () => (isReady.value && !missing.value ? current.value : undefined),
    () => found.value
)

/** Does the instruction for the user, where the pointer showed it. Then it counts as done, and the next one comes. */
const follow = (): void => {
    const instruction = current.value

    if (!instruction) {
        return
    }

    const size = instruction.type === 'add' ? getSize(instruction) : null
    const position = ghost.node?.position
        ?? (instruction.type === 'add' && size ? getFreePlace(size, instruction.position) : { x: 0, y: 0 })

    apply((state) => followInstruction(state, instruction, found.value, position))

    // What can't be done for them, such as a click, is passed over.
    if (!isInstructionDone(instruction, nodes.value, found.value)) {
        next()
    }
}

const ghostTemplate = computed(() => ghost.node && templates.value[ghost.node.templateId])
/** The component follows the pointer until it lands. */
const ghostPosition = computed((): Point | null => {
    const { node } = ghost

    if (!node || !scene.cursor || scene.drag === 'none') {
        return null
    }

    if (scene.drag === 'dropped') {
        return node.position
    }

    const { x, y } = fromEditor(scene.cursor)

    return { x: x - node.dimensions.width / 2, y: y - node.dimensions.height / 2 }
})

/** From pixels in the editor to a position in the document. */
const fromEditor = ({ x, y }: Point): Point => {
    const { width, height } = camera.value.viewport

    return toWorld({ x: x - width / 2, y: y - height / 2 })
}

const getAnchor = ({ nodeInstanceId, portInstanceId }: NodePortReference): Point | null => {
    const node = nodes.value[nodeInstanceId]
    const anchor = node?.anchors[portInstanceId]

    return node && anchor ? { x: node.position.x + anchor.dx, y: node.position.y + anchor.dy } : null
}

const ends = computed(() => {
    const wire = current.value?.type === 'connect' ? findInstructionWire(current.value, found.value) : null

    return wire && { from: getAnchor(wire.from), to: getAnchor(wire.to) }
})

const wirePath = computed(() => {
    const from = ends.value?.from
    const to = scene.drag === 'dropped' ? ends.value?.to : scene.cursor && fromEditor(scene.cursor)

    return scene.drag !== 'none' && from && to ? getWirePath(from, to) : null
})

/** The ports or the node that the instruction is about. They stay marked while the pointer waits. */
const marks = computed((): { ports: Point[]; node: DocumentNode | null } => {
    if (current.value?.type === 'click') {
        const { node: { id }, port } = current.value
        const node = found.value.get(id)
        const portId = node && port && findInstructionPort(node, port)
        const point = portId && getAnchor({ nodeInstanceId: node.instanceId, portInstanceId: portId })

        return { ports: point ? [point] : [], node: port ? null : (node ?? null) }
    }

    return { ports: [ends.value?.from, ends.value?.to].filter((point) => !!point), node: null }
})

const transform = computed(() => {
    const { x, y } = toScreen({ x: 0, y: 0 }, camera.value)

    return `translate(${x} ${y}) scale(${camera.value.zoom})`
})

const text = computed(() => (current.value ? getInstructionText(current.value, found.value, templates.value) : ''))
const missingName = computed(() => missing.value && getInstructionNames(missing.value, undefined, found.value, templates.value).node)

const POINTER = 'M1.954 1.303 14.783 5.356Q15.736 5.658 14.812 6.039L9.37 8.285C8.878 8.488 8.487 8.879 8.284 9.371L6.039 14.812Q5.657 15.737 5.356 14.783L1.302 1.955Q1.001 1.001 1.954 1.303Z'

const ui = useNodePenUi('instructions')
const searchUi = useNodePenUi('search')
const wireUi = useNodePenUi('wire')
</script>

<template>
    <div :class="ui()">
        <div v-if="scene.search" :style="{ position: 'absolute', left: `${scene.search.at.x}px`, top: `${scene.search.at.y}px` }" aria-hidden="true">
            <div :class="[searchUi(), searchUi('wide'), ui('search')]">
                <div :class="searchUi('input')">{{ scene.search.text }}</div>
                <div v-if="ghostTemplate && scene.search.text.length > 2" :class="searchUi('option')" data-highlighted>
                    <span :class="searchUi('icon')"><NodePenTemplateIcon :template="ghostTemplate" /></span>
                    <span :class="searchUi('text')">
                        <span :class="searchUi('name')">{{ ghostTemplate.name }}</span>
                        <span :class="searchUi('details')">{{ ghostTemplate.category }} - {{ ghostTemplate.subcategory }}</span>
                    </span>
                </div>
            </div>
        </div>
        <svg :class="ui('scene')" aria-hidden="true">
            <g :transform>
                <path v-if="wirePath" :class="wireUi('line')" :d="wirePath" />
                <circle v-for="({ x, y }, i) in marks.ports" :key="i" :class="ui('mark')" :cx="x" :cy="y" r="14" />
                <rect
                    v-if="marks.node"
                    :class="ui('mark')"
                    :x="marks.node.position.x - 6"
                    :y="marks.node.position.y - 6"
                    :width="marks.node.dimensions.width + 12"
                    :height="marks.node.dimensions.height + 12"
                    rx="12"
                />
                <g
                    v-if="ghost.node && ghostTemplate && ghostPosition"
                    :class="ui('ghost')"
                    :transform="`translate(${ghostPosition.x} ${ghostPosition.y})`"
                >
                    <NodePenNodeContent :node="ghost.node" :template="ghostTemplate" />
                </g>
            </g>
            <g v-if="scene.cursor" :transform="`translate(${scene.cursor.x} ${scene.cursor.y})`">
                <circle v-if="scene.isPressed" :class="ui('press')" r="16" />
                <path :class="ui('cursor')" :d="POINTER" transform="scale(1.7)" vector-effect="non-scaling-stroke" />
            </g>
        </svg>
        <div :class="ui('card')" role="group" aria-label="Instructions">
            <div :class="ui('text')" role="status">
                <template v-if="current">
                    <span :class="ui('count')">{{ index + 1 }} of {{ instructions.length }}</span>
                    <p>{{ text }}</p>
                    <p v-if="missing" :class="ui('note')">{{ missingName }} isn't on the canvas. Add it, or go on to the next one.</p>
                </template>
                <p v-else>You followed all the instructions.</p>
            </div>
            <button v-if="current" :class="ui('skip')" type="button" title="Do this one for me" @click="follow">{{ index + 1 < instructions.length ? 'Next' : 'Finish' }}</button>
            <button :class="ui('close')" type="button" aria-label="Close instructions" title="Close" @click="$emit('close')">
                <NodePenIcon :path="ICONS.close" :size="16" />
            </button>
        </div>
    </div>
</template>
