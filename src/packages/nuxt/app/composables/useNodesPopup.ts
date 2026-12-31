import { inject, provide, shallowRef } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'

export type MenuTarget =
    | { type: 'canvas' }
    | { type: 'node'; id: string }
    | { type: 'port'; nodeId: string; portId: string; direction: 'input' | 'output' }
    | { type: 'group'; id: string }
    /** The list that opens from the triangle on a value list. */
    | { type: 'options'; id: string }

export type FormName = 'color' | 'expression' | 'gradient' | 'graph-mapper' | 'md-slider' | 'number-slider' | 'value-list'

/** What is open over the canvas. `x` and `y` are a position in the window. */
export type NodesPopup =
    | { type: 'menu'; target: MenuTarget; x: number; y: number }
    /** A small text field for the name or the value of a port. */
    | { type: 'text'; field: 'label' | 'value'; nodeId: string; portId: string; x: number; y: number }
    | { type: 'search'; x: number; y: number }
    /** `id` is a node, or a group for its colour. */
    | { type: 'form'; form: FormName; id: string }

type PopupRef = ShallowRef<NodesPopup | null>

const KEY: InjectionKey<PopupRef> = Symbol('nodepen-popup')

// @lat: [[popups#Popups in Vue]]
/** Call once per editor. Only one popup is open at a time, so opening one closes the last. */
export function provideNodesPopup(): PopupRef {
    const popup: PopupRef = shallowRef(null)
    provide(KEY, popup)

    return popup
}

/** The open menu, search box or dialog. Set it to open another one, from your own components too. */
export function useNodesPopup(): PopupRef {
    const popup = inject(KEY)

    if (!popup) {
        throw new Error('useNodesPopup only works inside <NodePenEditor>')
    }

    return popup
}
