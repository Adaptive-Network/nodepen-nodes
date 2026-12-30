/**
 * The framework-neutral half of NodePen: document state, the actions that change it, and
 * the layout maths. The React components and the Nuxt layer both sit on top of this.
 *
 * Nothing reachable from here should import React. Run `npm run check:core` to see what still does.
 */

// TODO: point this at `./store/vanilla` once the store no longer needs React's bindings.
export { useStore as store } from './store/store'
export { rafBatcher } from './store/rafBatcher'
export { saveDocument } from './store/utils/saveDocument'
export * from './store/utils'
export * from './utils'

export type { NodesAppStore } from './store/store'
export type { NodesAppDispatch } from './store/dispatch'
export type * from './store/state'
export type { SelectionMode } from './utils/selection'
export type * from './types'
