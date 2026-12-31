# Theme

The look is plain CSS that both versions share, so an app can restyle the editor without a build step or a specific CSS framework. Only looks are configurable: node sizes are part of the layout maths.

## Tokens

Base variables such as `--np-ink` and `--np-surface` set the whole look. Each part reads its own variable first and then a base one, so `--np-node-fill` changes nodes alone.

[[src/packages/core/theme/tokens.css]] holds the values, with a dark preset under `np-theme-dark`. [[src/packages/core/theme/theme.ts#DEFAULT_THEME]] repeats the colours for code, and a test keeps the two equal.

## Colours outside CSS

Three.js cannot read CSS variables. [[src/packages/core/theme/theme.ts#resolveThemeColor]] paints the current value on a canvas pixel, which turns any CSS colour format into plain hex.

## Parts

Every part has one fixed class, `np-` plus its group and name, such as `np-node-body`. The names are public: apps style them, so renaming one breaks their CSS.

[[src/packages/core/theme/parts.css]] styles the canvas and panels of the Nuxt layer. [[src/packages/core/theme/popups.css]] styles the [[popups]] of both versions.

Side panels use `np-sidebar`, because `np-panel` is the panel node.

## Cascade layer

All theme CSS sits in `@layer nodes`, so an app's normal CSS wins without `!important`. UI SDK's own few styles come before it, so that the theme wins over those.

[[src/packages/react/postbuild.mjs]] does this for the packaged CSS, and [[src/packages/nuxt/nuxt.config.ts]] sets the order for the layer.

## Sizes

Sizes that the layout depends on, such as font sizes and port spacing, are attributes set by components. Changing them in CSS would move text away from the ports that the shared maths placed.

Corners are only looks, so variables such as `--np-node-radius` set them. That is why [[src/packages/nuxt/app/components/nodes/parts/NodePenNodeBody.vue]] draws a node as a rectangle: CSS can round one, but it cannot change part of a path.

## Fonts

Three variables name the fonts, and an app can set each to any font. Nodes keep their size, because sizes are saved in the document and people with different themes can share one.

[[src/packages/core/utils/dom/fitText.ts#fitText]] makes the text on a node smaller when its font is too wide for the room. It only makes up for the font: a name that is too long in any font is cut off, not shrunk.

[[src/packages/core/utils/dom/watchTextLength.ts#watchTextLength]] measures text again when a web font finishes loading or the theme changes. It watches one hidden sample per editor, because an observer on every text slows down zooming.

## Port icons

React draws port icons as components, and the Nuxt layer uses the same shapes as SVG strings in [[src/packages/core/theme/portTypeGlyphs.ts#PORT_TYPE_GLYPHS]]. A test fails and prints the new markup when the two differ.
