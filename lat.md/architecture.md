# Architecture

The state, layout maths and theme have no framework in them. React and Vue each add only components and event handling on top, so a rule about the document exists once.

## Layout

Source code is in [[src/packages]], with one folder each for the shared core, React and Nuxt. React and Nuxt may import from the core, but the core never imports from them, and they never import from each other.

React and Nuxt files import the core by its package name, like any app would. React files write `@/…` for their own package and `$` for the React store. Core files use `@core/…` and relative paths for their own.

The folders are npm workspaces, and each is a package: `@adaptive-network/nodepen-core`, `nodepen-react` and `nodepen-nuxt`. The root package is private and only holds shared tools and scripts.

## Packages

React and Nuxt depend on the core, so an app gets one copy of it. That matters because the store is a single object in the core: two copies would mean two stores.

So all three always have the same version, and React and Nuxt ask for exactly that core. [[scripts/set-version.mjs]] sets it. The packages are private, on GitHub Packages.

## Publishing

Publishing a GitHub release starts the `publish` workflow, which publishes all three packages. The version lives in the packages and the release's tag has to match it, so what is on `main` always shows what was released.

[[scripts/check-release.mjs]] stops the workflow before anything is published if they differ. It also keeps pre-releases off npm's `latest` tag, so apps don't get one by accident.

## Shared core

[[src/packages/core/index.ts]] exports everything that a version of the editor needs: the [[store]], shortcuts, geometry, templates and [[theme]] helpers. The package's other entry points are `/model` for the [[model-view]], `/types` and `/theme.css`. No other file can be imported from outside.

Nothing reachable from it may import React. [[scripts/check-core.mjs]] scans the folder and lists every file that does, or that imports from the React package. Run it with `npm run check:core`.

## React package

The npm package exports [[src/packages/react/app.tsx#NodesApp]], which copies its props into the store and renders the canvas, side controls and 3D view. Its components live in [[src/packages/react/components]] and [[src/packages/react/views]].

It is a fork of `nodepen/nodes`. Inside `core` and `react`, files keep the folders that upstream has under `src` where they can, so that git can still match upstream changes to the moved files.

## Nuxt package

The Vue version is a [[nuxt-layer]] in [[src/packages/nuxt]], published as source, because Nuxt builds layers with the app. `nuxt` and `vue` are peer dependencies, so the app's own are used.

## Build

`npm run build` in the root builds the core and then React, each into its own `dist`. React and Nuxt use the built core, so build again after any change in `core` before you check them.

[[src/packages/core/tsup.config.ts]] also writes `theme.css`, the shared [[theme]] on its own. [[src/packages/react/tsup.config.ts]] writes `styles.css`, which has the theme and React's Tailwind classes, so React apps need only that one.

## Skills

The [[skills]] folder has guides for coding agents that work in an app which uses this package, not for work on this repo. They repeat parts of the public API, so update them when props, events, theme names or document types change.

## Checks

Each half has its own tests and type check. Run both halves when you change `core`, because the layer's tests run against the built core.

In the root, run `npm run build`, then `npm run typecheck`, `npm test` and `npm run check:core`. They cover all three packages. `npm run build:playground` builds the layer's playground.
