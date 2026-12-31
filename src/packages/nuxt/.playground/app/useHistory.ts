import { shallowRef } from 'vue'
import type { Document } from '@adaptive-network/nodepen-core'

/** The smallest history that works: every edit makes a new document, so undo only has to put an old one back. */
export function useHistory(initial: Document) {
    const document = shallowRef(initial)
    let past: Document[] = []
    let future: Document[] = []

    const step = (from: Document[], to: Document[]): void => {
        const next = from.pop()

        if (next) {
            to.push(document.value)
            document.value = next
        }
    }

    return {
        document,
        save: (next: Document) => {
            past.push(document.value)
            future = []
            document.value = next
        },
        reset: (next: Document) => {
            past = []
            future = []
            document.value = next
        },
        undo: () => step(past, future),
        redo: () => step(future, past),
    }
}
