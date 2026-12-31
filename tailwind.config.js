// Colours come from src/theme/tokens.css. `np-text-dark/60` still works, by mixing with transparent.
const token = (name) => ({ opacityValue }) =>
  opacityValue === undefined || String(opacityValue).startsWith('var(')
    ? `var(--np-${name})`
    : `color-mix(in srgb, var(--np-${name}) calc(${opacityValue} * 100%), transparent)`

module.exports = {
  prefix: "np-",
  content: ["./src/**/*.tsx"],
  theme: {
    colors: {
      "dark": token('ink'),
      "light": token('surface'),
      "grey": token('surface-muted'),
      "grey-2": token('surface-muted-2'),
      "grey-3": token('surface-muted-3'),
      "pale": token('canvas'),
      "green": token('accent'),
      "swampgreen": token('accent-strong'),
      "darkgreen": token('accent-ink'),
      "error": token('error'),
      "error-2": token('error-strong'),
      "warn": token('warn'),
      "warn-2": token('warn-strong'),
    },
    fontFamily: {
      'sans': ['var(--np-font-sans)'],
      'mono': ['var(--np-font-mono)'],
      'panel': ['var(--np-font-panel)']
    },
    extend: {
      animation: {
        'march': 'march 1000ms infinite ease-in-out',
        'march-rotate': 'march-rotate 5000ms infinite linear',
        'menu-appear': 'menu-appear 125ms ease-in forwards'
      },
      keyframes: {
        'march': {
          'to': { 'stroke-dashoffset': '0' }
        },
        'march-rotate': {
          'from': { 'transform': 'rotate(0)' },
          'to': { 'transform': 'rotate(360deg)' }
        },
        'menu-appear': {
          '0%': { 'max-height': '0px' },
          '100%': { 'max-height': 'var(--np-active-menu-height)' }
        }
      },
      boxShadow: {
        main: '0px 4px 0 0 var(--np-shadow-color)',
        modal: 'px 4px 0 0 rgba(65, 65, 65, 0.3)',
        input: 'inset 0px 2px 0px 0px var(--np-shadow-color)'
      },
      padding: {
        '0.5': '2px'
      },
      height: {
        vh: '100vh',
        vw: '100vw',
      },
      width: {
        vh: '100vh',
        vw: '100vw',
      },
    },
  },
  plugins: [],
}
