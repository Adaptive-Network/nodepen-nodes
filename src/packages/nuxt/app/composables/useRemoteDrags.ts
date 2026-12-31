import { inject, onScopeDispose, provide, shallowReactive } from 'vue'
import type { InjectionKey } from 'vue'
import { getPresenceDrag, store } from '@adaptive-network/nodepen-core'
import type { NodesAppStore } from '@adaptive-network/nodepen-core'
import type { Point } from '../lib/canvas'
import { createInterpolation } from '../lib/interpolation'

type RemoteDrags = ReadonlyMap<string, Point>

const KEY: InjectionKey<RemoteDrags> = Symbol('nodepen-remote-drags')

// @lat: [[nuxt-layer#Presence#Remote drags]]
/**
 * Where nodes are while someone else drags them. The document only changes when they let go, and it can
 * arrive before or after the message that says so.
 */
export function followRemoteDrags(): RemoteDrags {
    const { apply } = store.getState().dispatch

    const positions = shallowReactive(new Map<string, Point>())
    const interpolations = new Map<string, ReturnType<typeof createInterpolation>>()
    const targets = new Map<string, Point>()

    const follow = (state: NodesAppStore): void => {
        for (const id of Object.keys(state.presence.drag)) {
            const drag = getPresenceDrag(state, id)
            const target = targets.get(id)
            const node = state.document.nodes[id]

            if (!drag || !node || (target?.x === drag.x && target.y === drag.y)) {
                continue
            }

            let interpolation = interpolations.get(id)

            if (!interpolation) {
                interpolation = createInterpolation((point) => positions.set(id, point))
                interpolation.jump(node.position)
                interpolations.set(id, interpolation)
            }

            interpolation.move({ x: drag.x, y: drag.y })
            targets.set(id, { x: drag.x, y: drag.y })
        }

        for (const [id, interpolation] of interpolations) {
            if (!getPresenceDrag(state, id)) {
                interpolation.stop()
                interpolations.delete(id)
                targets.delete(id)
                positions.delete(id)
            }
        }
    }

    /** Finished drags whose result is in the document: it moved after the drag did, or is already there. */
    const getFinished = ({ document, presence }: NodesAppStore, previous: NodesAppStore) =>
        Object.entries(presence.drag).flatMap(([id, sessions]) => {
            const position = document.nodes[id]?.position
            const hasMoved = position !== previous.document.nodes[id]?.position

            return Object.entries(sessions).flatMap(([sessionId, { x, y, isFinal }]) =>
                isFinal && (hasMoved || (position?.x === x && position.y === y)) ? [{ id, sessionId, x, y }] : []
            )
        })

    const unsubscribe = store.subscribe((state, previous) => {
        if (state.presence === previous.presence
            && state.document.nodes === previous.document.nodes
            && state.registry.remoteDrags === previous.registry.remoteDrags) {
            return
        }

        follow(state)

        const finished = getFinished(state, previous)

        if (finished.length > 0) {
            // Not right away: a change inside a listener would reach the other listeners in the wrong order.
            queueMicrotask(() => apply(({ presence, registry }) => {
                for (const { id, sessionId, x, y } of finished) {
                    // The app may send the same drag again. This is how it is recognised.
                    ;(registry.remoteDrags[id] ??= {})[sessionId] = { x, y }
                    delete presence.drag[id]?.[sessionId]
                }
            }))
        }
    })

    follow(store.getState())

    onScopeDispose(() => {
        unsubscribe()
        interpolations.forEach(({ stop }) => stop())
    })

    return positions
}

export function provideRemoteDrags(): void {
    provide(KEY, followRemoteDrags())
}

export function useRemoteDrags(): RemoteDrags {
    return inject(KEY, () => new Map(), true)
}
