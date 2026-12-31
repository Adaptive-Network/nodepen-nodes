# NodePen core

What every version of the NodePen editor shares: the store, document types, layout maths, theme and 3D view. It has no React or Vue in it. The [React](../react) and [Nuxt](../nuxt) packages are built on it.

You only need to install it yourself to work with documents in code, or to build another version of the editor. If your app also has `nodepen-react` or `nodepen-nuxt`, use the same version of all of them, because two cores would mean two stores.

| Import | What it has |
| --- | --- |
| `@adaptive-network/nodepen-core` | The store, helpers such as `createInstance`, and all types |
| `@adaptive-network/nodepen-core/types` | Only the types |
| `@adaptive-network/nodepen-core/model` | The 3D view. It brings in three.js, so load it when you need it |
| `@adaptive-network/nodepen-core/theme.css` | The theme's variables, parts and fonts |

See [Install](../../../README.md#install) for the registry.
