# Architecture

The state, layout maths and theme have no framework in them. React and Vue each add only components and event handling on top, so a rule about the document exists once.

## Layout

Source code is in [[src/packages]], with one folder each for the shared core, React and Nuxt. React and Nuxt may import from the core, but the core never imports from them, and they never import from each other.

React files write `@core/…` for the core, `@/…` for their own package and `$` for the React store. Core files use only `@core/…` and relative paths.

The folders are not npm workspaces. The root `package.json` builds `core` and `react` into one package, `@nodepen/nodes`, whose import paths do not depend on where the source files are.

## Shared core

[[src/packages/core/index.ts]] exports everything that a version of the editor needs: the [[store]], shortcuts, geometry, templates and [[theme]] helpers. The Nuxt layer imports nothing else from the core, except the [[model-view]].

Nothing reachable from it may import React. [[scripts/check-core.mjs]] scans the folder and lists every file that does, or that imports from the React package. Run it with `npm run check:core`.

## React package

The npm package exports [[src/packages/react/app.tsx#NodesApp]], which copies its props into the store and renders the canvas, side controls and 3D view. Its components live in [[src/packages/react/components]] and [[src/packages/react/views]].

It is a fork of `nodepen/nodes`. Inside `core` and `react`, files keep the folders that upstream has under `src` where they can, so that git can still match upstream changes to the moved files.

## Nuxt package

The Vue version is a [[nuxt-layer]] in [[src/packages/nuxt]], with its own dependencies and lockfile. It is not an npm workspace, so the React package installs without Nuxt.

## Build

The root build writes `dist`, and the Nuxt layer reads its aliases from there. After any change in `core`, run `npm run build` in the root before you check the layer.

[[tsup.config.ts]] builds the JavaScript, and [[postbuild.js]] writes two stylesheets: `styles.css` for React, with its Tailwind classes, and `theme.css` with only the shared [[theme]].

## Skills

The [[skills]] folder has guides for coding agents that work in an app which uses this package, not for work on this repo. They repeat parts of the public API, so update them when props, events, theme names or document types change.

## Checks

Each half has its own tests and type check. Run both halves when you change `core`, because the layer's tests run against the built core.

In the root, run `npm test`, `npm run compile`, `npm run check:core` and `npm run build`. In `src/packages/nuxt`, run `npm test`, `npm run typecheck` and `npm run build`, which builds the playground.
