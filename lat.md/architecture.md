# Architecture

The state, layout maths and theme have no framework in them. React and Vue each add only components and event handling on top, so a rule about the document exists once.

## Shared core

[[src/core.ts]] exports everything that a version of the editor needs: the [[store]], shortcuts, geometry, templates and [[theme]] helpers. The Nuxt layer imports nothing else from `src`, except the [[model-view]].

Nothing reachable from it may import React. [[scripts/check-core.mjs]] bundles the entry points and lists every file that does. Run it with `npm run check:core`.

## React package

The npm package exports [[src/app.tsx#NodesApp]], which copies its props into the store and renders the canvas, side controls and 3D view. Its components live in [[src/components]] and [[src/views]].

It is a fork of `nodepen/nodes`. Files stay where upstream has them, so that upstream changes still merge easily.

## Nuxt package

The Vue version is a [[nuxt-layer]] in [[nuxt]], with its own dependencies and lockfile. It is not an npm workspace, so the React package installs without Nuxt.

## Build

The root build writes `dist`, and the Nuxt layer reads its aliases from there. After any change in `src`, run `npm run build` in the root before you check the layer.

[[tsup.config.ts]] builds the JavaScript, and [[postbuild.js]] writes two stylesheets: `styles.css` for React, with its Tailwind classes, and `theme.css` with only the shared [[theme]].

## Skills

The [[skills]] folder has guides for coding agents that work in an app which uses this package, not for work on this repo. They repeat parts of the public API, so update them when props, events, theme names or document types change.

## Checks

Each half has its own tests and type check. Run both halves when you change `src`, because the layer's tests run against the built core.

In the root, run `npm test`, `npm run compile`, `npm run check:core` and `npm run build`. In `nuxt`, run `npm test`, `npm run typecheck` and `npm run build`, which builds the playground.
