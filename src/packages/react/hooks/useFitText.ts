import { useCallback, type RefCallback } from 'react'
import { fitText } from '@core/utils/dom/fitText'

/** A ref for a `<text>` that shows `text` and has to fit in `room`, whatever font the theme sets. See `fitText`. */
export const useFitText = (text: string | undefined, room: number): RefCallback<SVGTextElement> =>
    useCallback((element) => (element ? fitText(element, room) : undefined), [text, room])
