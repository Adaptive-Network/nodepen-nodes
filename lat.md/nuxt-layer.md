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

The panels for document info, script controls and people float over the canvas, and the components are in a sidebar. The `panels` prop chooses which to show, and a slot adds the app's own.

[[src/packages/nuxt/app/lib/controls.ts]] decides how each script control shows and edits its value.

The React version's home bar, profile button, agent panel and tests panel are left out, because they belong to one product.

### Components

The sidebar lists every component by library: Grasshopper's own tabs, and then one for each tab that plugins add. Libraries fold, and a search box finds components by name. React has two small pop-ups instead.

[[src/packages/nuxt/app/lib/library.ts#getLibraries]] sorts the templates that the app passed in, so leaving out a template also leaves it out here. With few templates, every library starts unfolded.

The sidebar is over the canvas and not beside it, so that an instruction's pointer can go into it. The store keeps its width as `inset`, and nodes shift along with its edge, so that it never opens over them. Nodes that this would push out at the other side stay in view. It starts collapsed when the editor is narrow, and phones have none. An editor that is locked for a while keeps it, switched off.

[[src/packages/nuxt/app/composables/useNodePlacement.ts#useNodePlacement]] adds a component: by dragging, or at a free place with a click. A double click adds only one. Letting go over the sidebar cancels.

## Presence

Presence is what other people are doing now: cursors, cameras, selections, unfinished wires and drags. The editor reports its own user and draws the others, and the app carries it between them.

[[src/packages/nuxt/app/composables/useActivity.ts#useActivity]] reports at most once per frame, and only when something changed. [[src/packages/core/store/utils/syncPresence.ts#syncPresence]] puts the others into the store and touches only what differs.

### Remote drags

While someone else drags a node, only its drawn position moves. The document changes when they let go, and it can arrive before or after the message that says so.

[[src/packages/nuxt/app/composables/useRemoteDrags.ts#followRemoteDrags]] handles both orders, so the node does not jump back in between.

## Overlay

The `overlay` slot draws an app's own components over the canvas and under the panels. Only those components react to the pointer, so the canvas still works between them.

The slot is beside the element that the canvas listens on, so using a component in it never pans, selects or triggers a shortcut. [[src/packages/nuxt/app/components/overlay/NodePenNodeAnchor.vue]] keeps its content at a node or a port, at the same size at every zoom.

### References to nodes

[[src/packages/nuxt/app/composables/useNodeReference.ts#useNodeReference]] follows one node or port. It gives its box in the document, its box in pixels from the corner of the editor, and its element.

The boxes come from the [[store]] and not from measuring the page, so they are right in the same frame, also during pans and [[nuxt-layer#Presence#Remote drags]]. The element is a function, because Vue can replace it.

### Highlights

The `highlights` prop points out nodes, ports and wires in one of four tones. The app decides what a tone means. A highlight is not a selection, so it works in a read-only editor and never saves.

[[src/packages/nuxt/app/components/annotations/NodePenHighlight.vue]] draws one in the canvas, under the nodes and wires, so that it never covers what it is about. Something that is gone has no highlight.

To bring nodes into view, an app calls the store's `revealNodes` action. It leaves the camera alone when they are all visible. The canvas does the same once when it opens, because a script can be anywhere.

## Instructions

[[src/packages/nuxt/app/components/overlay/NodePenInstructions.vue]] goes in the overlay and shows one of the [[document#Instructions]] at a time. A pointer demonstrates it over and over until the user has done it, and then the next one comes.

"Next" does an instruction for the user, so the results add up: what one adds stays for the one after it. It passes over a click. The user can also close them all. Someone who comes back goes on after the last one that the document has the result of.

Clicks are heard on the window before the canvas handles them, because the overlay is mounted before the canvas is.

### Gestures

A demonstration is only drawn: the wire and the component that the pointer drags are not in the document.

It does unfold the real sidebar, because the pointer needs the real button to go to. On a canvas too narrow for both, it leaves the sidebar alone and the component comes in from below. The search box after a double click is drawn too, because the real one would take the focus.

[[src/packages/nuxt/app/composables/useInstructionGesture.ts#useInstructionGesture]] plays the gesture, and [[src/packages/nuxt/app/lib/gestures.ts]] works out the steps. The pointer waits while the user is busy or has a menu open. With reduced motion it goes straight to where the gesture ends and stays there.
