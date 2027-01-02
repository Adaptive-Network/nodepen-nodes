/** A node in an instruction. It names a node of the script that the instruction was made with. */
export type InstructionNode = {
    /** Of a node in the starting script, or of one that an earlier instruction adds. */
    id: string
    templateId: string
}

/** A port by its place among the inputs or outputs, because its id differs between copies of a component. */
export type InstructionPort = { direction: 'input' | 'output'; index: number }

/** Where someone takes a new component from. */
export type AddMethod = 'library' | 'search'

/** One thing for someone to do in the editor. */
export type Instruction = {
    id: string
    /** Shown instead of the text that describes the action. */
    text?: string
} & (
    | {
        /** Drag a component onto the canvas. Later instructions name it by `node.id`. */
        type: 'add'
        node: InstructionNode
        /** How to add it: drag it out of the library, which is the default, or double-click the canvas and search for it. */
        via?: AddMethod
        /** Where it was when the instruction was made. */
        position?: { x: number; y: number }
    }
    | {
        /** Press a node, or one of its ports. */
        type: 'click'
        node: InstructionNode
        port?: InstructionPort
    }
    | {
        /** Drag a wire from an output to an input. */
        type: 'connect'
        from: InstructionNode & { index: number }
        to: InstructionNode & { index: number }
    }
)
