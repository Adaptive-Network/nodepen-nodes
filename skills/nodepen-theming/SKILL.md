---
name: nodepen-theming
description: Changes how the NodePen editor looks in a Nuxt app, with CSS variables, extra classes or replaced components. Use when someone wants NodePen in their brand colours, a dark mode, other node colours, corners, fonts, wires, menus or side panels, a different look per node type, their own component for a node, or asks why a NodePen style has no effect.
---

# Theme the NodePen editor

The look is plain CSS, so you need no build step and no particular CSS framework. There are three ways to change it. Take the first one that is enough, because each next one is more work to keep up when NodePen changes.

| You want | Use |
| --- | --- |
| Other colours, fonts, corners or line widths | 1. Variables |
| Something that has no variable, or utility classes on a part | 2. Classes |
| Other content or another shape | 3. Your own component |

All NodePen CSS is in the cascade layer `nodes`. Normal CSS in the app wins without `!important`. If the app's CSS is in layers too, the order matters: put `@layer nodes, …yours;` before the other styles.

## 1. Variables

Load a stylesheet with the `css` option in `nuxt.config.ts`. Start with the base colours. Everything follows them:

```css
:root {
    --np-ink: #312e81; /* text, outlines and wires */
    --np-ink-muted: #a5b4fc;
    --np-surface: #ffffff; /* nodes, menus and panels */
    --np-surface-muted: #e0e7ff;
    --np-canvas: #eef2ff; /* the page behind the nodes */
    --np-accent: #f0abfc; /* selection, grid and highlights */
    --np-accent-strong: #c026d3;
    --np-accent-ink: #4a044e;
    --np-font-sans: Inter, sans-serif;
}
```

The others are `--np-surface-muted-2`, `--np-surface-muted-3`, `--np-info`, `--np-error`, `--np-error-strong`, `--np-warn`, `--np-warn-strong`, `--np-shadow-color`, `--np-presence-strength` and the fonts below.

Then change single parts with their own variables, which win over the base ones. They are named after the part, such as `--np-node-fill`, `--np-node-radius`, `--np-wire-stroke`, `--np-grid-stroke`, `--np-menu-fill` and `--np-sidebar-width`. **Don't guess a name: a wrong one does nothing, and nothing warns you.** List them all from the checkout:

```sh
grep -oh 'var(--np-[a-z0-9-]*' ../nodepen-nodes/src/packages/core/theme/*.css | sort -u
```

**Fonts.** Any font works in each of these, also one that is not monospace in `--np-font-mono`:

- `--np-font-sans`: menus, dialogs and small values.
- `--np-font-panel`: node names, panels and side panels. `--np-font-panel-weight` is its weight, 800 by default. Set it to a weight that the font has.
- `--np-font-mono`: port names and data.

The variable only names the font. Load it too, with `@font-face`, a package such as `@fontsource-variable/inter`, or Nuxt Fonts. Nuxt Fonts skips `--np-*` variables by default: set `fonts: { processCSSVariables: true }`. Nodes keep their size in every font, and text in a wide font gets smaller where it needs to.

**One type of node.** Every node has its type in an attribute:

```css
[data-node-type='panel'] {
    --np-node-fill: #fef9c3;
}
```

The types are `generic-node`, `generic-parameter`, `number-slider`, `md-slider`, `graph-mapper`, `panel`, `value-list`, `boolean-toggle`, `color-swatch`, `color-gradient`, `relay`, `expression`, `script` and `cluster`.

**Dark mode.** Put the class `np-theme-dark` on `<html>` for the dark preset. It has to be there and not on an element around the editor, so that everything picks it up:

```ts
useHead({ htmlAttrs: { class: () => (isDark.value ? 'np-theme-dark' : '') } })
```

If you also set base colours on `:root`, they win over the preset, because your CSS comes after the layer. Set your own dark values too, in `.np-theme-dark { … }`, below the `:root` rule.

**Corners.** A radius needs a unit, such as `12px`. Node corners look best up to about `20px`, because the ports stay where they are.

## 2. Classes

Every part has a fixed class, such as `np-node-body`. You can write CSS for it, or add your own classes beside it:

```ts
// app/app.config.ts
export default defineAppConfig({
    nodepen: {
        node: { body: 'my-node' },
        wire: { line: 'my-wire' },
        model: { root: 'my-model' },
    },
})
```

The first word after `np-` is the group and the rest is the part: `np-node-body` is `node: { body }`. A group's own class, such as `np-model`, is `root`. For a part with a dash in its name, use quotes: `np-sidebar-button` is `sidebar: { button }`, and `np-node-resize-backdrop` is `node: { 'resize-backdrop' }`.

Nodes, wires and groups are SVG. Use `fill`, `stroke` and `stroke-width` there, not `background` and `border`. Menus, dialogs and side panels are HTML.

A few states are attributes on the node: `data-selected`, `data-hidden` and `data-presence`.

## 3. Your own component

A component in the app replaces the layer's one of the same name. Put it **directly in `app/components`**, not in a subfolder, where Nuxt would add the folder's name to it.

- `NodePenNodeLabel.vue` is the name in the middle of each node.
- `NodePenPanel.vue`, `NodePenNumberSlider.vue` and so on are one type of node each.

Copy the original from `src/packages/nuxt/app/components` in the checkout and change that, and keep the same props. In the copy, change the relative imports: composables are auto-imported in the app, and types and helpers come from `@adaptive-network/nodepen-core`. Files in the layer's `lib` folder are not auto-imported.

```vue
<!-- app/components/NodePenColorSwatch.vue -->
<script setup lang="ts">
import type { DocumentNode } from '@adaptive-network/nodepen-core'

defineProps<{ node: DocumentNode }>()
</script>

<template>
    <rect class="my-swatch" :width="node.dimensions.width" :height="node.dimensions.height" />
    <NodePenPortHandle :node direction="output" />
</template>
```

- The root is inside an `<svg>`, already moved to the node's position. Draw from (0, 0) to `node.dimensions`.
- Keep the ports: `<NodePenPortHandle>` for each end that the original has. Without it, nobody can connect the node.
- Selecting and dragging still work, because the element around your component handles them.

Restart the dev server after you add or remove such a file.

## What you can't theme

Node sizes, the space between ports and font sizes inside nodes. They are part of the maths that places ports and wires, so changing them in CSS moves things apart. The colour of a swatch, a group or a person is data, and comes from the document or from `presence`.

## Check your work

Look at the page in light and dark, with a node selected, a node hidden (Ctrl+Q), a menu open (right-click a node) and a dialog open (double-click a slider). Those states use other variables than a plain node, and are where contrast problems hide.
