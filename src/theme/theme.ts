// @lat: [[theme#Tokens]]
/**
 * The theme shared by the React version and the Nuxt layer.
 *
 * Every value here is exposed as a css variable: `ink` is `--np-ink`. The values themselves live in
 * `tokens.css`; `theme.spec.ts` checks that the two files agree.
 */
export const DEFAULT_THEME = {
    /** Text, outlines and wires. */
    ink: '#414141',
    'ink-muted': '#A8A8A8',
    /** Nodes, panels and menus. */
    surface: '#FFFFFF',
    'surface-muted': '#E7E7E7',
    'surface-muted-2': '#D8D8D8',
    'surface-muted-3': '#C9C9C9',
    /** The page behind the nodes. */
    canvas: '#EFF2F2',
    /** Selection, grid and highlights. */
    accent: '#98E2C6',
    'accent-strong': '#7BBFA5',
    'accent-ink': '#093824',
    info: '#3FCCDD',
    error: '#FF7171',
    'error-strong': '#DD6363',
    warn: '#FFBE71',
    'warn-strong': '#E3AF71',
} as const

export type ThemeColor = keyof typeof DEFAULT_THEME

export const DARK_THEME: Record<ThemeColor, string> = {
    ink: '#E4E9E7',
    'ink-muted': '#7F8886',
    surface: '#2B3130',
    'surface-muted': '#3B4341',
    'surface-muted-2': '#4A5350',
    'surface-muted-3': '#5E6865',
    canvas: '#1C2120',
    accent: '#2F7D62',
    'accent-strong': '#5FB394',
    'accent-ink': '#98E2C6',
    info: '#23808C',
    error: '#B84848',
    'error-strong': '#D66A6A',
    warn: '#96682C',
    'warn-strong': '#C28D48',
}

/** A css reference to a theme colour, falling back to the default when no theme css is loaded. */
export const themeColor = <T extends ThemeColor>(name: T) =>
    `var(--np-${name}, ${DEFAULT_THEME[name]})` as const

/**
 * The current value of a theme colour as `#rrggbb`, for code that cannot read css variables, such as
 * three.js. `element` decides which theme applies. The result does not update when the theme changes.
 */
export const resolveThemeColor = (name: ThemeColor, element: Element): string => {
    const value = getComputedStyle(element).getPropertyValue(`--np-${name}`).trim()
    const context = document.createElement('canvas').getContext('2d')

    if (!value || !context) {
        return DEFAULT_THEME[name]
    }

    // Painting a pixel turns any css colour, `oklch()` included, into plain rgb. An invalid colour is
    // ignored by the canvas, which leaves the default in place.
    context.fillStyle = DEFAULT_THEME[name]
    context.fillStyle = value
    context.fillRect(0, 0, 1, 1)

    const [r, g, b] = context.getImageData(0, 0, 1, 1).data

    return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}
