# NodePen

NodePen draws and edits node graphs, such as Grasshopper scripts, in the browser. One store and one theme serve two versions of the editor: a React package and a Nuxt layer.

Start with [[architecture]], then read the file for the part that you change.

- [[architecture]]: how the shared core, the React package and the Nuxt layer fit together, and how to build and check them.
- [[document]]: the document format, node types and solutions.
- [[store]]: the state that both versions share, and how edits are saved.
- [[theme]]: variables, classes and CSS layers that make the look configurable.
- [[nuxt-layer]]: the Vue version, its boundary with the app, and other people's activity.
- [[popups]]: menus, dialogs, search and tooltips on UI SDK.
- [[model-view]]: the 3D view, and how it stays out of the main bundle.
- [[tests]]: the behaviour that tests must keep covering.
