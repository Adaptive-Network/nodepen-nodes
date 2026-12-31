import { shallowRef, watch } from 'vue'
import type { ShallowRef } from 'vue'
import { watchTextLength } from '@nodepen/nodes/core'

type ElementRef = Readonly<ShallowRef<SVGTextElement | null>>

/** How long the `<text>` that shows `text` is, in the theme's font. */
export function useTextLength(element: ElementRef, text: () => string | undefined): Readonly<ShallowRef<number>> {
    const length = shallowRef(0)

    watch(
        [element, text],
        ([textElement], _, onCleanup) => {
            if (textElement) {
                onCleanup(watchTextLength(textElement, (value) => (length.value = value)))
            }
        },
        { flush: 'post', immediate: true }
    )

    return length
}
