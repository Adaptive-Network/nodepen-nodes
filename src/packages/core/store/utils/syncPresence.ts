import type { DocumentPresence } from '@core/types'
import { deepEqual } from '@core/utils/common'
import type { NodesAppState } from '../state'

/** Changes only what is different, so that whatever did not change keeps its identity. */
const syncRecord = <T,>(current: Record<string, T>, next: Record<string, T> | undefined): void => {
    const source = next ?? {}

    for (const key of Object.keys(current)) {
        const nextEntry = source[key]
        if (nextEntry === undefined) {
            delete current[key]
        } else if (!deepEqual(current[key], nextEntry)) {
            current[key] = nextEntry
        }
    }
    for (const [key, nextEntry] of Object.entries(source)) {
        if (current[key] === undefined) {
            current[key] = nextEntry as T
        }
    }
}

/** Puts what the app knows about the other people in the document into the store. */
export const syncPresence = (state: NodesAppState, presence: Partial<DocumentPresence> | null | undefined): void => {
    state.presence.sessionId = presence?.sessionId ?? ''
    syncRecord(state.presence.sessions, presence?.sessions)
    syncRecord(state.presence.cursors, presence?.cursors)
    syncRecord(state.presence.cameras, presence?.cameras)
    syncRecord(state.presence.selection, presence?.selection)
    syncRecord(state.presence.selectionRegions, presence?.selectionRegions)
    syncRecord(state.presence.wires, presence?.wires)
    syncRecord(state.presence.drag, presence?.drag)
}
