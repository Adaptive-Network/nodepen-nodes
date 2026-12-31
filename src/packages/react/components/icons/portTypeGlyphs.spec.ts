import { renderToStaticMarkup } from 'react-dom/server'
import { getPortTypeGlyph } from '@/components/icons/PortTypeIcon'
import { COLORS } from '@core/constants'
import type { DataTreeValueType } from '@core/types'
import { PORT_TYPE_GLYPHS } from '@core/theme/portTypeGlyphs'

/** The React glyph as plain svg, with the two colours swapped for the ones that the css part sets. */
const render = (type: string): string =>
    renderToStaticMarkup(getPortTypeGlyph(type as DataTreeValueType, 10))
        .replaceAll(COLORS.LIGHT, 'currentColor')
        .replaceAll(COLORS.DARK, 'var(--np-port-icon-fill, var(--np-ink))')
        .replace(/-?\d+\.\d+/g, (n) => String(Number(Number(n).toFixed(2))))
        .replace(/><\/(path|line|circle|ellipse)>/g, '/>')

describe('port type glyphs', () => {
    // @lat: [[tests#Theme#Port icons match between versions]]
    it.each(Object.keys(PORT_TYPE_GLYPHS))('%s is drawn the same in React and in the Nuxt layer', (type) => {
        expect(PORT_TYPE_GLYPHS[type]).toBe(render(type))
    })
})
