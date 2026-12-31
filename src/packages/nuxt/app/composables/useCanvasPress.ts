import { onMounted, onScopeDispose } from 'vue'
import { getNodeTypeForTemplate, store, tryGetTemplate } from '@adaptive-network/nodepen-core'
import type { NodePenNodeType } from '@adaptive-network/nodepen-core'
import type { FormName, MenuTarget } from './useNodesPopup'
import { useNodesPopup } from './useNodesPopup'

const MAX_DISTANCE = 15
const MAX_DURATION_MS = 600
/** Keeps the pointer off the first item of a new menu. */
const OFFSET = 6

const FORMS: Partial<Record<NodePenNodeType, FormName>> = {
    'color-gradient': 'gradient',
    'color-swatch': 'color',
    'expression': 'expression',
    'graph-mapper': 'graph-mapper',
    'md-slider': 'md-slider',
    'number-slider': 'number-slider',
}

const getNodeType = (id: string): NodePenNodeType => {
    const templateId = store.getState().document.nodes[id]?.templateId ?? ''

    return getNodeTypeForTemplate(tryGetTemplate(templateId))
}

const getTarget = (element: Element): MenuTarget => {
    const find = (attribute: string): Element | null => element.closest(`[${attribute}]`)

    const nodeId = find('data-node-id')?.getAttribute('data-node-id')

    if (nodeId) {
        const port = find('data-port-id')

        return port
            ? {
                  type: 'port',
                  nodeId,
                  portId: port.getAttribute('data-port-id')!,
                  direction: port.getAttribute('data-direction') as 'input' | 'output',
              }
            : { type: 'node', id: nodeId }
    }

    const groupId = find('data-group-id')?.getAttribute('data-group-id')

    return groupId ? { type: 'group', id: groupId } : { type: 'canvas' }
}

/** A right click on the canvas opens a menu, and a double click opens the search box or a node's form. */
export function useCanvasPress() {
    const popup = useNodesPopup()

    let press: { target: Element; x: number; y: number; time: number } | null = null
    let isMouse = true

    const isEditable = (): boolean => !!store.getState().app.flags.isEditable

    const onPointerdown = (e: PointerEvent): void => {
        isMouse = e.pointerType === 'mouse'

        // The target is only right now. After this, the canvas captures the pointer to pan.
        press = isMouse && e.button === 2
            ? { target: e.target as Element, x: e.clientX, y: e.clientY, time: e.timeStamp }
            : null
    }

    const onPointerup = (e: PointerEvent): void => {
        if (!press || e.button !== 2) {
            return
        }

        const { target, x, y, time } = press
        press = null

        // Otherwise the canvas was panned.
        const isClick = Math.hypot(e.clientX - x, e.clientY - y) <= MAX_DISTANCE && e.timeStamp - time <= MAX_DURATION_MS

        if (isClick && isEditable()) {
            popup.value = { type: 'menu', target: getTarget(target), x: e.clientX + OFFSET, y: e.clientY + OFFSET }
        }
    }

    const onDblclick = (e: MouseEvent): void => {
        if (!isMouse) {
            return
        }

        const target = getTarget(e.target as Element)

        if (target.type === 'canvas' || target.type === 'group') {
            if (isEditable()) {
                popup.value = { type: 'search', x: e.clientX, y: e.clientY }
            }

            return
        }

        const id = target.type === 'port' ? target.nodeId : target.id
        const form = FORMS[getNodeType(id)]

        // You can always read an expression.
        if (form && (isEditable() || form === 'expression')) {
            popup.value = { type: 'form', form, id }
        }
    }

    const abort = new AbortController()

    onMounted(() => {
        const root = store.getState().registry.canvasRoot.current
        const { signal } = abort

        root?.addEventListener('pointerdown', onPointerdown, { signal, capture: true })
        root?.addEventListener('pointerup', onPointerup, { signal })
        root?.addEventListener('dblclick', onDblclick, { signal })
    })

    onScopeDispose(() => abort.abort())
}
