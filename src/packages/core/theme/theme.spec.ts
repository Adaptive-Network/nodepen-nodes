import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DARK_THEME, DEFAULT_THEME, themeColor } from './theme'

const css = readFileSync(join(__dirname, 'tokens.css'), 'utf8')

const readColors = (selector: string): Record<string, string> => {
    const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0]
    const matches = [...block.matchAll(/--np-([\w-]+): (#[0-9a-f]{6});/g)]

    return Object.fromEntries(matches.map(([, name, value]) => [name, value.toUpperCase()]))
}

describe('theme', () => {
    // @lat: [[tests#Theme#Colours match between CSS and code]]
    it.each([
        [':root', DEFAULT_THEME],
        ['.np-theme-dark', DARK_THEME],
    ])('%s in tokens.css matches theme.ts', (selector, theme) => {
        expect(readColors(selector)).toEqual(theme)
    })

    it('refers to a colour by variable, with the default as fallback', () => {
        expect(themeColor('surface-muted')).toBe('var(--np-surface-muted, #E7E7E7)')
    })
})
