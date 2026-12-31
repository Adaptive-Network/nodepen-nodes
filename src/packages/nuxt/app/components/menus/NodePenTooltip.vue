<script setup lang="ts">
import { computed, onMounted, onScopeDispose, shallowRef, watch } from 'vue'
import { Tooltip, TooltipContent } from '@ui-sdk/vue/tooltip'
import { getDataTreeSummary, getNodeTypeForTemplate, store, tryGetSingleValue, tryGetTemplate } from '@adaptive-network/nodepen-core'
import type { DataTree, NodeTemplate } from '@adaptive-network/nodepen-core'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { useNodesPopup } from '../../composables/useNodesPopup'
import { ICONS } from '../../lib/icons'
import { getPortText } from '../../lib/portLabel'

/** Explains a port or a component after the pointer has rested on it for a moment. */
const DELAY_MS = 300
const OFFSET = 8
const MAX_ROWS = 5

type Tip = {
    x: number
    y: number
    label: string
    description: string
    template?: NodeTemplate
    portType?: string
    /** Left out for a component, and null while there is no solution. */
    values?: DataTree | null
}

const tip = shallowRef<Tip | null>(null)
const popup = useNodesPopup()

const getTip = (element: Element, x: number, y: number): Tip | null => {
    const state = store.getState()

    const listed = state.templates[element.closest('[data-template-id]')?.getAttribute('data-template-id') ?? '']

    if (listed) {
        return { x, y, label: listed.name, description: listed.description, template: listed }
    }

    const nodeId = element.closest('[data-node-id]')?.getAttribute('data-node-id')
    const node = nodeId ? state.document.nodes[nodeId] : undefined
    const template = node && tryGetTemplate(node.templateId)

    if (!nodeId || !node || !template) {
        return null
    }

    const type = getNodeTypeForTemplate(template)

    if (element.closest('[data-node-label]')) {
        return { x, y, label: template.name, description: template.description, template }
    }

    const port = element.closest('[data-port-id]')
    // Ports without a name of their own, such as the one on a slider, don't need explaining.
    const hasNamedPorts = type === 'generic-node' || type === 'expression' || type === 'script'
    const isWholeNode = type === 'generic-parameter' || type === 'relay'

    if (!isWholeNode && !(port && hasNamedPorts)) {
        return null
    }

    const portId = isWholeNode ? 'output' : port!.getAttribute('data-port-id')!
    const direction = portId in node.outputs ? 'output' : 'input'
    const text = getPortText(state, nodeId, portId, direction)

    return text && {
        x,
        y,
        label: text.label,
        description: text.description,
        portType: text.typeName,
        values:
            state.solution.data?.nodeSolutionData?.[nodeId]?.portSolutionData?.[portId]?.dataTree
            ?? node.values[portId]
            ?? null,
    }
}

let timer: ReturnType<typeof setTimeout> | undefined

const hide = (): void => {
    clearTimeout(timer)
    tip.value = null
}

const onPointermove = (e: PointerEvent): void => {
    hide()

    if (e.pointerType === 'mouse' && e.buttons === 0 && !popup.value) {
        timer = setTimeout(() => {
            tip.value = getTip(e.target as Element, e.clientX + OFFSET, e.clientY + OFFSET)
        }, DELAY_MS)
    }
}

const abort = new AbortController()

onMounted(() => {
    // Also around the libraries, which are beside the canvas.
    const root = store.getState().registry.canvasRoot.current?.parentElement

    for (const [type, listener] of [['pointermove', onPointermove], ['pointerleave', hide], ['pointerdown', hide], ['wheel', hide]] as const) {
        root?.addEventListener(type, listener as EventListener, { signal: abort.signal, passive: true })
    }
})

onScopeDispose(() => {
    abort.abort()
    clearTimeout(timer)
})

watch(popup, hide)

const count = computed(() => {
    const { values } = tip.value ?? {}
    const total = values?.stats?.valueCount

    return values ? `${total} value${total === 1 ? '' : 's'}` : 'No data yet'
})

type Row = { key?: string | number; value: string; isAfterGap?: boolean }

/** The first few rows and the last one. */
const cut = (rows: Row[]): Row[] =>
    rows.length > MAX_ROWS ? [...rows.slice(0, MAX_ROWS), { ...rows.at(-1)!, isAfterGap: rows.length > MAX_ROWS + 1 }] : rows

const rows = computed((): Row[] => {
    const { values } = tip.value ?? {}

    switch (values?.stats?.treeStructure) {
        case 'single': {
            const value = tryGetSingleValue(values)

            return value ? [{ value: value.description }] : []
        }
        case 'list':
            return cut((values.branches[0]?.values ?? []).map(({ description }, i) => ({ key: i, value: description })))
        case 'tree':
            return cut(values.branches.map(({ path, values }) => ({ key: path, value: `n=${values.length}` })))
        default:
            return []
    }
})

const ui = useNodePenUi('tooltip')
</script>

<template>
    <Tooltip v-if="tip" :open="true" @update:open="$event || hide()">
        <TooltipContent :class="ui()" :anchor="{ x: tip.x, y: tip.y }" side="bottom" align="start" :side-offset="0">
            <div :class="ui('section')">
                <span :class="ui('icon')">
                    <NodePenTemplateIcon v-if="tip.template" :template="tip.template" />
                    <svg v-else width="20" height="20"><NodePenPortIcon :type="tip.portType ?? 'data'" :x="0" :y="0" /></svg>
                </span>
                <div :class="ui('text')">
                    <div :class="ui('title')">{{ tip.label }}</div>
                    <div :class="ui('description')">{{ tip.description }}</div>
                </div>
            </div>
            <div v-if="tip.values !== undefined" :class="ui('section')" data-border>
                <span :class="ui('icon')"><NodePenIcon :path="ICONS.search" :size="18" /></span>
                <div :class="ui('text')">
                    <div :class="ui('title')">{{ count }}</div>
                    <template v-if="rows.length > 0">
                        <div :class="ui('description')">{{ getDataTreeSummary(tip.values) }}</div>
                        <div :class="ui('data')">
                            <div v-for="(row, i) in rows" :key="i" :class="ui('row')" :data-after-gap="row.isAfterGap || undefined">
                                <span v-if="row.key !== undefined" :class="ui('key')">{{ row.key }}</span>
                                <span :class="ui('value')">{{ row.value }}</span>
                            </div>
                        </div>
                    </template>
                </div>
            </div>
        </TooltipContent>
    </Tooltip>
</template>
