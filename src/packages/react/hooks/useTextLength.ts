import { useCallback, useState, type RefCallback } from 'react'
import { watchTextLength } from '@core/utils/dom/watchTextLength'

/** A ref for a `<text>` that shows `text`, and how long it is in the theme's font. */
export const useTextLength = (text: string | undefined): [ref: RefCallback<SVGTextElement>, length: number] => {
    const [length, setLength] = useState(0)

    const ref = useCallback(
        (element: SVGTextElement | null) => (element ? watchTextLength(element, setLength) : undefined),
        [text]
    )

    return [ref, length]
}
