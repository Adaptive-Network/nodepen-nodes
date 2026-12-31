import { watchTextLength } from './watchTextLength'

/** Width of an average character in the default fonts, as a part of the font size. */
const CHARACTER_WIDTH = 0.6

/**
 * The font size at which a text fits in `room`. Only makes up for a font that is wider than the default ones:
 * a text that is too long in any font stays readable, and is cut off instead.
 *
 * @param length How long the text is at `fontSize`.
 */
export const getFittingFontSize = (fontSize: number, length: number, characters: number, room: number): number => {
    if (length <= room) {
        return fontSize
    }

    const expected = characters * CHARACTER_WIDTH * fontSize

    return fontSize * Math.min(1, Math.max(room, expected) / length)
}

/**
 * Makes a text smaller while its font is too wide for the room it has. Node sizes don't depend on the font,
 * because they are saved in the document, and other people can see it in another theme.
 *
 * The element needs a `font-size` attribute, which is the size to use when there is enough room. Start again
 * when the words or the room change.
 *
 * @returns A function that stops it.
 */
export const fitText = (element: SVGTextElement, room: number): (() => void) =>
    watchTextLength(element, (length) => {
        const fontSize = Number(element.getAttribute('font-size'))
        const current = Number.parseFloat(element.style.fontSize) || fontSize
        const characters = [...(element.textContent ?? '').trim()].length
        const next = getFittingFontSize(fontSize, (length * fontSize) / current, characters, room)

        // Text is not measured to the last decimal, so a small difference is not a change.
        if (Math.abs(next - current) >= 0.1) {
            element.style.fontSize = next === fontSize ? '' : `${next}px`
        }
    })
