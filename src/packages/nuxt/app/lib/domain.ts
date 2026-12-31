export type Domain = { min: number; max: number }

/** What is typed in the two fields of a range. */
export type DomainText = { min: string; max: string }

/** Reads a range in either order. Text that is not a number falls back to what it was. */
export const parseDomain = ({ min, max }: DomainText, fallback: Domain): Domain => {
    const parse = (text: string, other: number): number => {
        const value = Number.parseFloat(text)

        return Number.isFinite(value) ? value : other
    }

    const [a, b] = [parse(min, fallback.min), parse(max, fallback.max)]

    return { min: Math.min(a, b), max: Math.max(a, b) }
}

export const toText = ({ min, max }: Domain, format: (value: number) => string = String): DomainText => ({
    min: format(min),
    max: format(max),
})
