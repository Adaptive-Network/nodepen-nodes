# Nuxt layer

The Nuxt layer is the Vue version of the editor. An app extends it and uses `NodePenEditor`, which gives it the canvas, all node types, side panels, menus and the 3D view.

[[src/packages/nuxt/README.md]] is the guide for people who use it. The [[src/packages/nuxt/.playground]] app is for development.

## Boundary with the app

The app passes data in as props and hears about everything else as events. The editor never calls a server, so anything that needs one, such as naming a new port or editing a script, is an event.

[[src/packages/nuxt/app/components/NodePenEditor.vue]] declares the props and events. [[src/packages/nuxt/app/components/canvas/NodePenCanvas.vue]] copies them into the [[store]] and turns the store's callbacks into events.

One edit can save more than once, so saves in the same tick become a single `update:document`. Vue's proxies are removed on the way in, because the store must hold plain objects.

## Component folders

Components are grouped in folders that follow the React code where it has a match, such as `nodes`, `annotations`, `icons` and `model-view`. `panels` holds what React keeps in `controls`, and `menus` its popups.

A node type has one file in `nodes`. The pieces that types share are in `nodes/parts`, and their dialogs in `nodes/forms`.

Folders are not part of a component's name. [[src/packages/nuxt/nuxt.config.ts]] turns that Nuxt default off, because apps use and replace components by name, so moving a file must not rename it.

## Styling by apps

Apps have three independent ways to restyle: CSS variables, extra classes in `app.config.ts`, and replacing a component with one of the same name.

[[src/packages/nuxt/app/composables/useNodePenUi.ts#useNodePenUi]] joins the fixed class of a part with the app's own. See [[theme#Parts]].

## Editing a node

Values change through [[src/packages/nuxt/app/lib/edit.ts#editNode]], which also expires the [[document#Solution]]. Groups change through [[src/packages/nuxt/app/lib/edit.ts#editGroup]], which only saves, because a group never changes a result.

## Dragging

Pointer handling lives in composables that return listeners, so a component stays a template. Cancelling a drag always puts everything back, also when the component goes away halfway.

[[src/packages/nuxt/app/composables/useSelectionDrag.ts#useSelectionDrag]] moves the selection, and [[src/packages/nuxt/app/composables/usePointerDrag.ts#usePointerDrag]] is for handles inside a node. A press that never moves does not save.

[[src/packages/nuxt/app/composables/useNodePlacement.ts#useNodePlacement]] adds a component from the library as one of the [[document#Provisional nodes]], until you let go.

## Side panels

The panels for document info, script controls, libraries and people float over the canvas. The `panels` prop chooses which to show, and a slot adds the app's own.

[[src/packages/nuxt/app/lib/library.ts]] sorts templates into the libraries, and [[src/packages/nuxt/app/lib/controls.ts]] decides how each script control shows and edits its value.

The React version's home bar, profile button, agent panel and tests panel are left out, because they belong to one product.

## Presence

Presence is what other people are doing now: cursors, cameras, selections, unfinished wires and drags. The editor reports its own user and draws the others, and the app carries it between them.

[[src/packages/nuxt/app/composables/useActivity.ts#useActivity]] reports at most once per frame, and only when something changed. [[src/packages/core/store/utils/syncPresence.ts#syncPresence]] puts the others into the store and touches only what differs.

### Remote drags

While someone else drags a node, only its drawn position moves. The document changes when they let go, and it can arrive before or after the message that says so.

[[src/packages/nuxt/app/composables/useRemoteDrags.ts#followRemoteDrags]] handles both orders, so the node does not jump back in between.
