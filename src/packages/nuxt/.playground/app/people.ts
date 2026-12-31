import { onScopeDispose, shallowRef } from 'vue'
import type { Document, DocumentPresence } from '@adaptive-network/nodepen-core'

type Presence = Partial<DocumentPresence>

/**
 * Two people who are not really there. In your app, every browser sends its `activity` to your server, and
 * gets back what the others are doing.
 */
export function usePeople(getDocument: () => Document) {
    const presence = shallowRef<Presence>({})
    let time = 0

    // Nuxt runs this on the server too, where a timer would never stop.
    if (import.meta.server) return presence

    const timer = setInterval(() => {
        time += 0.2

        const [first, second] = Object.values(getDocument().nodes)

        presence.value = {
            sessionId: 'me',
            sessions: {
                me: { userId: 'me', name: 'You', color: '#98e2c6', kind: 'user', status: 'idle' },
                jo: { userId: 'jo', name: 'Jo', color: '#79d3f6', kind: 'user', status: 'idle' },
                agent: {
                    userId: 'agent',
                    name: 'Agent',
                    color: '#f6b879',
                    kind: 'agent',
                    status: 'working',
                    chirp: Math.floor(time / 10) % 2 === 0 ? 'Looking at your wires' : 'Almost done',
                },
            },
            cursors: {
                jo: { x: 600 + 200 * Math.cos(time), y: 350 + 120 * Math.sin(time) },
                agent: { x: 900 + 60 * Math.sin(time / 2), y: 200 + 40 * Math.cos(time / 3) },
            },
            selection: { jo: first ? [first.instanceId] : [], agent: second ? [second.instanceId] : [] },
        }
    }, 200)

    onScopeDispose(() => clearInterval(timer))

    return presence
}
