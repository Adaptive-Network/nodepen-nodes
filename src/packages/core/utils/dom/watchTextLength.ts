type Listener = (length: number) => void

type Watched = { element: SVGTextElement; listener: Listener }

/** The texts of one editor, and the sample that shows when its fonts change. */
type Editor = { texts: Set<Watched>; sample: HTMLElement }

const editors = new Map<Element, Editor>()

/** Texts to measure in the next frame. */
const queue = new Set<Watched>()

let observer: ResizeObserver | undefined

const measureQueue = (): void => {
    const watched = [...queue]
    queue.clear()

    // Reads everything before any listener writes, so that a large document has one layout and not hundreds.
    const lengths = watched.map(({ element }) => element.getComputedTextLength())

    watched.forEach(({ listener }, i) => listener(lengths[i]))
}

const measure = (texts: Iterable<Watched>): void => {
    if (queue.size === 0) {
        requestAnimationFrame(measureQueue)
    }

    for (const text of texts) {
        queue.add(text)
    }
}

const handleFontsLoaded = (): void => editors.forEach(({ texts }) => measure(texts))

/** One hidden line in each of the theme's fonts. Its size changes when the theme gets another font. */
const createSample = (): HTMLElement => {
    const sample = document.createElement('div')

    sample.style.cssText = 'width: max-content; font-size: 100px; white-space: nowrap'

    for (const font of ['sans', 'panel', 'mono']) {
        const line = document.createElement('span')

        line.textContent = 'NodePen 0123'
        line.style.fontFamily = `var(--np-font-${font})`
        line.style.fontWeight = `var(--np-font-${font}-weight, 400)`
        sample.append(line)
    }

    return sample
}

const getEditor = (element: SVGTextElement): [host: Element, editor: Editor] => {
    let svg = element.ownerSVGElement

    while (svg?.ownerSVGElement) {
        svg = svg.ownerSVGElement
    }

    const host = svg?.parentElement ?? document.body
    const existing = editors.get(host)

    if (existing) {
        return [host, existing]
    }

    if (editors.size === 0) {
        document.fonts.addEventListener('loadingdone', handleFontsLoaded)
    }

    const sample = createSample()
    const box = document.createElement('div')

    box.ariaHidden = 'true'
    box.style.cssText = 'position: absolute; width: 0; height: 0; overflow: hidden; visibility: hidden'
    box.append(sample)
    // Inside the editor, because an app can set the fonts on any element around it.
    host.append(box)

    const editor: Editor = { texts: new Set(), sample }
    editors.set(host, editor)

    observer ??= new ResizeObserver((entries) => {
        for (const { target } of entries) {
            for (const { sample, texts } of editors.values()) {
                if (sample === target) {
                    measure(texts)
                }
            }
        }
    })
    observer.observe(sample)

    return [host, editor]
}

/**
 * Reports how long a text is, now and each time that its font changes: a web font can finish loading much
 * later, and the theme can switch to another one. Start again when the words change.
 *
 * It watches one sample for each editor. An observer on every text makes zooming a large document slow.
 *
 * @returns A function that stops it.
 */
export const watchTextLength = (element: SVGTextElement, listener: Listener): (() => void) => {
    const [host, editor] = getEditor(element)
    const watched = { element, listener }

    editor.texts.add(watched)
    measure([watched])

    return () => {
        editor.texts.delete(watched)
        queue.delete(watched)

        if (editor.texts.size === 0 && editors.get(host) === editor) {
            observer?.unobserve(editor.sample)
            editor.sample.parentElement?.remove()
            editors.delete(host)

            if (editors.size === 0) {
                document.fonts.removeEventListener('loadingdone', handleFontsLoaded)
            }
        }
    }
}
