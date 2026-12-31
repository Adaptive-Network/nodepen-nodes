import type { PortFlag } from './PortFlag'
import type { PortAccess } from '../templates/PortTemplate'

export type PortConfiguration = {
    label: string | null
    description?: string
    typeName?: string
    flags: PortFlag[]
    access?: PortAccess // scripting components
    /**
     * Which of its template's inputs or outputs this port is, from 0, or `null` for a port that the user added.
     * Only there once a port was added to or removed from that side of the node. Until then, `order` says it.
     */
    templateIndex?: number | null
}
