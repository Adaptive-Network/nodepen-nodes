import { nextTick, onScopeDispose, shallowReactive, watch } from 'vue'
import { createInstance, findInstructionPort, store, tryGetTemplate } from '@adaptive-network/nodepen-core'
import type { DocumentNode, Instruction, InstructionNodes, InstructionPort } from '@adaptive-network/nodepen-core'
import { getEditor, toScreen } from '../lib/canvas'
import type { Point } from '../lib/canvas'
import { getFreePlace } from '../lib/freePlace'
import { createHand, createScene } from '../lib/gestures'
import { getLibraries } from '../lib/library'
import { useNodesPopup } from './useNodesPopup'

/** How long the editor has to be left alone before a gesture plays again. */
const IDLE_MS = 2500
const PAUSE_MS = 900
/** From this width, the canvas has room for what is dragged beside an open sidebar. */
const MIN_WIDTH = 600

/** The middle of a part of the editor, in pixels from the top left corner of the editor. */
const getMiddle = (element: Element): Point => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const editor = getEditor()!.getBoundingClientRect()

    return { x: left - editor.left + width / 2, y: top - editor.top + height / 2 }
}

const isShown = (element: Element | null | undefined): element is HTMLElement => !!element?.getClientRects().length

// @lat: [[nuxt-layer#Instructions#Gestures]]
/**
 * Plays an instruction with a pointer of its own, again and again, until the instruction changes. It waits while the
 * user does something. Nothing in the document changes: what the pointer holds is only drawn.
 */
export function useInstructionGesture(instruction: () => Instruction | undefined, found: () => InstructionNodes) {
    const scene = shallowReactive(createScene())
    /** The component that an `add` drags, where it will land. */
    const ghost = shallowReactive<{ node: DocumentNode | null }>({ node: null })

    const popup = useNodesPopup()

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

        const clear = find('[data-library-clear]')
        const button = find('[data-library]')

        if (!isShown(button)) {
            return null
        }

        if (button.getAttribute('aria-expanded') !== 'true') {
            if (store.getState().camera.viewport.width < MIN_WIDTH) {
                return null
            }

            await press(button, () => button.click())
        }

        const isListed = () => isShown(find(`[data-template-id="${CSS.escape(templateId)}"]`))

        if (!isListed() && isShown(clear)) {
            await press(clear, () => clear.click())
        }

        const library = getLibraries(Object.values(store.getState().templates)).find(({ sections }) =>
            sections.some(({ templates }) => templates.some(({ guid }) => guid === templateId))
        )
        const heading = library && find(`[data-category="${CSS.escape(library.name)}"]`)

        if (!isListed() && isShown(heading)) {
            await press(heading, () => heading.click())
        }

        const item = find(`[data-template-id="${CSS.escape(templateId)}"]`)

        if (!isShown(item)) {
            return null
        }

        item.scrollIntoView({ block: 'nearest' })

        return item
    }

    /** Double-clicks the canvas and types the name. The box is only drawn, because the real one would take the focus. */
    const playSearch = async (name: string, getPlace: () => Point, hand: ReturnType<typeof createHand>): Promise<void> => {
        await hand.moveTo(getPlace, 1000)

        for (const pause of [90, 250]) {
            await hand.press(getPlace, 90)
            hand.release()
            await hand.stayAt(getPlace, pause)
        }

        for (let length = 0; length <= name.length; length++) {
            scene.search = { at: getPlace(), text: name.slice(0, length) }
            await hand.stayAt(getPlace, 70)
        }

        const getOption = (): Point => ({ x: getPlace().x - 60, y: getPlace().y + 42 })

        await hand.stayAt(getPlace, 300)
        await hand.moveTo(getOption, 500)
        await hand.press(getOption)
        scene.search = null
        scene.drag = 'dropped'
        hand.release()
        await hand.stayAt(getOption, wait)
    }

    const playAdd = async (
        { node: { templateId }, position, via }: Extract<Instruction, { type: 'add' }>,
        hand: ReturnType<typeof createHand>,
        signal: AbortSignal
    ): Promise<void> => {
        const template = tryGetTemplate(templateId)

        if (!template) {
            return
        }

        // First, because opening the library can move the canvas.
        const item = via === 'search' ? null : await openLibrary(templateId, hand, signal)

        if (!ghost.node) {
            const node = createInstance(template, store.getState().ui.preferences)

            ghost.node = { ...node, position: getFreePlace(node.dimensions, position) }
        }

        const { position: { x, y }, dimensions: { width, height } } = ghost.node
        const getEnd = (): Point => toScreen({ x: x + width / 2, y: y + height / 2 }, store.getState().camera)

        if (via === 'search') {
            await playSearch(template.name, getEnd, hand)
            return
        }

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

        // What the user opened comes first, such as the search box.
        if (!current || popup.value) {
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

    const startLater = (): void => {
        clearTimeout(timer)
        timer = setTimeout(start, IDLE_MS)
    }

    watch(popup, (open) => (open ? stop() : startLater()))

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
            startLater()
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
