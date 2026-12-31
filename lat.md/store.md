# Store

One Zustand store holds the document, camera, selection, open menus and the app's callbacks. It is a singleton, so a page should show one editor at a time.

[[src/packages/core/store/vanilla.ts#store]] has no framework attached. React reads it through [[src/packages/react/store/store.ts#useStore]] and Vue through [[src/packages/nuxt/app/composables/useNodesStore.ts#useNodesStore]].

## Changing state

Every change goes through `dispatch`, either as a named action or as a function given to `apply`. Immer replaces each object that changed and keeps the rest, so comparing references is enough to spot a change.

[[src/packages/core/store/dispatch.ts#createDispatch]] has the actions. Automatic freezing is off in the store.

## Subscriptions in Vue

A component selects a slice and gets it as a `shallowRef`. Deep reactivity would wrap the whole document in proxies and defeat the reference checks.

The selector runs again when the store changes, and also when a prop or ref that it reads changes.

## Loading

When the app passes in a document, it replaces the one in the store. Local state that points to nodes that are gone is cleaned up, so that an undo or someone else's edit cannot leave a menu open on a deleted node.

[[src/packages/core/store/utils/pruneDocumentReferences.ts#pruneDocumentReferences]] does the cleaning.

## Saving

Saving means telling the app: [[src/packages/core/store/utils/saveDocument.ts#saveDocument]] passes a snapshot to the app's callback, without [[document#Provisional nodes]]. The app decides where to keep it.

## Undo history

The store keeps no history. The undo and redo shortcuts only call the app, which answers by passing in an older or newer document. That way, history can include changes made on a server.

## Frame batching

Pointer moves can arrive faster than the screen draws. [[src/packages/core/store/rafBatcher.ts#rafBatcher]] keeps the last update for each key and applies them together, once per frame.

Before you finish a drag, call `flushSync` to apply the last move, or `cancel` to drop it.

## Camera

Panning moves the drawn canvas with a CSS transform instead of redrawing it. The SVG is larger than the window, and is only redrawn when a pan ends, zooms or runs out of drawn space.

`position` is where the camera is and `anchor` is where the scene was last drawn. [[src/packages/core/store/utils/camera.ts#getCameraTranslation]] gives the difference, and [[src/packages/core/store/utils/camera.ts#handleOverdrawLimit]] redraws in time.

## Shortcuts

[[src/packages/core/store/hotkeys.ts#handleHotkeyDown]] runs every keyboard shortcut for both versions. Each version only listens for the keys. The Nuxt layer skips those meant for a field, menu, dialog or button.

When editing is off, only shortcuts that leave the document alone work.
