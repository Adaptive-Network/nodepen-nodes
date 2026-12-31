import type { ObjectDirective } from 'vue'
import { fitText } from '@adaptive-network/nodepen-core'

type Fitted = { text: string | null; room: number; stop: () => void }

const fitted = new WeakMap<SVGTextElement, Fitted>()

const fit = (element: SVGTextElement, room: number): void => {
    const text = element.textContent
    const previous = fitted.get(element)

    if (previous?.text === text && previous.room === room) {
        return
    }

    previous?.stop()
    fitted.set(element, { text, room, stop: fitText(element, room) })
}

/** `v-fit-text="room"` keeps a `<text>` inside its room, whatever font the theme sets. See `fitText`. */
export const vFitText: ObjectDirective<SVGTextElement, number> = {
    mounted: (element, { value }) => fit(element, value),
    updated: (element, { value }) => fit(element, value),
    beforeUnmount: (element) => fitted.get(element)?.stop(),
}
