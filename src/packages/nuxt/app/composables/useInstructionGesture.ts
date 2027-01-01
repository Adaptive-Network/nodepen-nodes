import { nextTick, onScopeDispose, shallowReactive, watch } from 'vue'
import { createInstance, findInstructionPort, store, tryGetTemplate } from '@adaptive-network/nodepen-core'
import type { DocumentNode, Instruction, InstructionNodes, InstructionPort } from '@adaptive-network/nodepen-core'
import { toScreen } from '../lib/canvas'
import type { Point } from '../lib/canvas'
import { createHand, createScene, findFreePlace } from '../lib/gestures'
import { getComponentLibrary, getParameterLibrary } from '../lib/library'

/** How long the editor has to be left alone before a gesture plays again. */
const IDLE_MS = 2500
const PAUSE_MS = 900

const getEditor = (): HTMLElement | null => store.getState().registry.canvasRoot.current?.parentElement ?? null

/** The middle of a part of the editor, in pixels from the top left corner of the editor. */
const getMiddle = (element: Element): Point => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const editor = getEditor()!.getBoundingClientRect()

    return { x: left - editor.left + width / 2, y: top - editor.top + height / 2 }
}

const isShown = (element: Element | null | undefined): element is HTMLElement => !!element?.getClientRects().length

/** Where a component from the library would go: where the instruction says, or else the nearest place that is free. */
const getPlace = ({ width, height }: DocumentNode['dimensions'], wanted: Point | undefined): Point => {
    const { camera, document } = store.getState()
    const { viewport, zoom, position } = camera

    // Right of the library when there is room, and below the text of the instruction.
    const left = viewport.width > 900 ? 350 : 20
    const origin = toScreen({ x: 0, y: 0 }, camera)
    const area = {
        x: (left - origin.x) / zoom,
        y: (110 - origin.y) / zoom,
        width: (viewport.width - left - 20) / zoom,
        height: (viewport.height - 130) / zoom,
    }

    const taken = Object.values(document.nodes).map(({ position, dimensions }) => ({ ...position, ...dimensions }))
    const model = getEditor()?.querySelector('.np-model')

    if (isShown(model)) {
        const { x, y } = getMiddle(model)
        const { width, height } = model.getBoundingClientRect()

        taken.push({
            x: (x - width / 2 - origin.x) / zoom,
            y: (y - height / 2 - origin.y) / zoom,
            width: width / zoom,
            height: height / zoom,
        })
    }

    return findFreePlace({ width, height }, wanted ?? { x: position.x - width / 2, y: -position.y - height / 2 }, area, taken)
}

// @lat: [[nuxt-layer#Instructions#Gestures]]
/**
 * Plays an instruction with a pointer of its own, again and again, until the instruction changes. It waits while the
 * user does something. Nothing in the document changes: what the pointer holds is only drawn.
 */
export function useInstructionGesture(instruction: () => Instruction | undefined, found: () => InstructionNodes) {
    const scene = shallowReactive(createScene())
    /** The component that an `add` drags, where it will land. */
    const ghost = shallowReactive<{ node: DocumentNode | null }>({ node: null })

    // Without motion, the pointer goes straight to the end and stays there.
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
    const wait = isStill ? Infinity : PAUSE_MS

    const getPoint = (id: string, port?: InstructionPort) => (): Point => {
        const { camera, document, registry: { drag } } = store.getState()
        const node = document.nodes[found().get(id)?.instanceId ?? '']

        if (!node) {
            return scene.cursor ?? { x: 0, y: 0 }
        }

        const portId = port && findInstructionPort(node, port)
        const anchor = (portId && node.anchors[portId]) || { dx: node.dimensions.width / 2, dy: node.dimensions.height / 2 }
        const moved = drag.isActive && drag.includedNodeIds[node.instanceId] ? drag : { dx: 0, dy: 0 }

        return toScreen({ x: node.position.x + anchor.dx + moved.dx, y: node.position.y + anchor.dy + moved.dy }, camera)
    }

    /** Opens the library at a component, by showing which buttons to press. Returns null if it can't be there. */
    const openLibrary = async (templateId: string, hand: ReturnType<typeof createHand>, signal: AbortSignal) => {
        const find = (selector: string) => getEditor()?.querySelector(`.np-panels ${selector}`)

        const press = async (element: HTMLElement, act: () => void): Promise<void> => {
            element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
            await hand.moveTo(() => getMiddle(element), 800)
            await hand.press(() => getMiddle(element))
            act()
            hand.release()
            await nextTick()
            signal.throwIfAborted()
        }

        const templates = Object.values(store.getState().templates)
        const isParameter = getParameterLibrary(templates).some(({ templates }) => templates.some(({ guid }) => guid === templateId))
        const library = isParameter ? 'parameters' : 'components'
        const button = find(`[data-library="${library}"]`)

        if (!isShown(button)) {
            return null
        }

        if (button.getAttribute('aria-expanded') !== 'true') {
            await press(button, () => button.click())
        }

        if (library === 'components') {
            const [category, sections] = [...getComponentLibrary(templates)].find(([, sections]) =>
                sections.some(({ templates }) => templates.some(({ guid }) => guid === templateId))
            ) ?? []
            const section = sections?.find(({ templates }) => templates.some(({ guid }) => guid === templateId))

            for (const tab of [
                category && `[data-category="${CSS.escape(category)}"]`,
                section && `[data-section="${CSS.escape(section.name)}"]`,
            ]) {
                const element = tab ? find(tab) : null

                if (isShown(element) && element.getAttribute('aria-pressed') !== 'true') {
                    await press(element, () => element.click())
                }
            }
        }

        const item = find(`[data-template-id="${CSS.escape(templateId)}"]`)

        if (!isShown(item)) {
            return null
        }

        item.scrollIntoView({ block: 'nearest' })

        return item
    }

    const playAdd = async (
        { node: { templateId }, position }: Extract<Instruction, { type: 'add' }>,
        hand: ReturnType<typeof createHand>,
        signal: AbortSignal
    ): Promise<void> => {
        const template = tryGetTemplate(templateId)

        if (!template) {
            return
        }

        if (!ghost.node) {
            const node = createInstance(template, store.getState().ui.preferences)

            ghost.node = { ...node, position: getPlace(node.dimensions, position) }
        }

        const { position: { x, y }, dimensions: { width, height } } = ghost.node
        const getEnd = (): Point => toScreen({ x: x + width / 2, y: y + height / 2 }, store.getState().camera)

        const item = await openLibrary(templateId, hand, signal)
        // Without the library, such as on a phone, it comes in from below.
        const getStart = (): Point =>
            item?.isConnected ? getMiddle(item) : { x: getEnd().x, y: getEditor()!.clientHeight - 20 }

        await hand.moveTo(getStart, 800)
        await hand.press(getStart)
        scene.drag = 'held'
        await hand.moveTo(getEnd, 1400)
        scene.drag = 'dropped'
        hand.release()
        await hand.stayAt(getEnd, wait)
    }

    const play = async (current: Instruction, signal: AbortSignal): Promise<void> => {
        const hand = createHand(scene, signal, isStill)

        if (current.type === 'add') {
            await playAdd(current, hand, signal)
        } else if (current.type === 'click') {
            const getTarget = getPoint(current.node.id, current.port)

            await hand.moveTo(getTarget, 1000)
            await hand.press(getTarget)
            await hand.stayAt(getTarget, 150)
            hand.release()
            await hand.stayAt(getTarget, wait)
        } else {
            const getFrom = getPoint(current.from.id, { direction: 'output', index: current.from.index })
            const getTo = getPoint(current.to.id, { direction: 'input', index: current.to.index })

            await hand.moveTo(getFrom, 900)
            await hand.press(getFrom)
            scene.drag = 'held'
            await hand.moveTo(getTo, 1400)
            scene.drag = 'dropped'
            hand.release()
            await hand.stayAt(getTo, wait)
        }

        await hand.rest(500)
    }

    let controller: AbortController | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let isUserPressing = false

    const stop = (): void => {
        clearTimeout(timer)
        controller?.abort()
        Object.assign(scene, createScene())
    }

    const start = (): void => {
        stop()

        const current = instruction()

        if (!current) {
            return
        }

        controller = new AbortController()
        const { signal } = controller

        void (async () => {
            while (!signal.aborted) {
                await play(current, signal)
            }
        })().catch((error: unknown) => {
            if (!signal.aborted) {
                throw error
            }
        })
    }

    watch(instruction, () => {
        ghost.node = null

        // Someone who just did the last one may go on right away, such as by dragging on from a port.
        if (!isUserPressing) {
            start()
        }
    }, { immediate: true })

    // The user's own hand comes first. Clicks that this makes itself have no pointer event.
    const abort = new AbortController()
    const options = { signal: abort.signal, capture: true }

    window.addEventListener('pointerdown', ({ target }) => {
        if (target instanceof Element && getEditor()?.contains(target) && !target.closest('.np-overlay')) {
            isUserPressing = true
            stop()
        }
    }, options)

    const resume = (): void => {
        if (isUserPressing) {
            isUserPressing = false
            clearTimeout(timer)
            timer = setTimeout(start, IDLE_MS)
        }
    }

    window.addEventListener('pointerup', resume, options)
    window.addEventListener('pointercancel', resume, options)

    onScopeDispose(() => {
        abort.abort()
        stop()
    })

    return { scene, ghost }
}
