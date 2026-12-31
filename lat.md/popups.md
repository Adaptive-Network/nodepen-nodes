# Popups

Menus, dialogs, the search box and tooltips use UI SDK in both versions. It handles focus, arrow keys, typing to find an entry, Escape and presses outside, and adds almost no styles.

UI SDK is in beta, so its version is pinned exactly in both packages. Upgrade the React and Vue packages together. The look comes from [[src/packages/core/theme/popups.css]].

## Popups in Vue

The Nuxt layer holds one open popup per editor, so opening one closes the last. Components open one by setting [[src/packages/nuxt/app/composables/useNodesPopup.ts#useNodesPopup]], and apps can do the same from their own components.

[[src/packages/nuxt/app/components/menus/NodePenPopups.vue]] draws whichever is open, and closes a form when its node disappears.

## Menus in React

React keeps its open menus in the store, as upstream does, and each is drawn in a UI SDK popover. A menu closes itself with [[src/packages/react/views/document-view/layers/transient-element-overlay/common/ActiveMenuContext.ts#useCloseMenu]].

That function leaves a menu alone if another has already taken its place, which happens when one entry opens the next menu.

## Where popups render

React's menus render inside the editor's root element rather than the page body, so that theme variables set around the editor still reach them.

[[src/packages/react/views/document-view/layers/transient-element-overlay/common/useAnchor.ts#useAnchor]] turns editor positions into the window positions that UI SDK expects.

## Search

Search first lists components with exactly the typed keyword and then the closest names. Shortcuts skip the list: `0<5<10` adds a slider and a leading quote adds a panel.

[[src/packages/nuxt/app/lib/search.ts#searchTemplates]] ranks the results in the layer, and [[src/packages/core/utils/templates/tryMatchTextSearch.ts#tryMatchTextSearch]] reads the shortcuts for both versions.
