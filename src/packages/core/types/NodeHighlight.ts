/** Something on the canvas to point out. It is not part of the document, and has nothing to do with the selection. */
export type NodeHighlight = {
    nodeId: string
    /** One of its ports, instead of the whole node. */
    portId?: string
    /** With `portId` as an input: the wire that comes from this output. */
    source?: { nodeId: string; portId: string }
    /** What it means, which is a colour of the theme. `info` unless you say otherwise. */
    tone?: 'info' | 'success' | 'warning' | 'error'
}
