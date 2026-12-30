/**
 * The framework-neutral half of NodePen: document state, the actions that change it, and
 * the layout maths. The React components and the Nuxt layer both sit on top of this.
 *
 * Nothing reachable from here may import React. `npm run check:core` checks this.
 */

export { store } from './store/vanilla'
export { rafBatcher } from './store/rafBatcher'
export { handleHotkeyDown, handleHotkeyUp } from './store/hotkeys'
export { saveDocument } from './store/utils/saveDocument'
export * from './store/utils'
export * from './utils'
export * from './theme/theme'

export { initialState } from './store/state'
export { CAMERA, DEFAULT_DOCUMENT_PREFERENCES, DIMENSIONS, getLanguageDocumentPreferences } from './constants'
export { getNodeExtents } from './utils/node-dimensions'
export { getProvisionalId } from './utils/nodes/getProvisionalId'
export { getRoundedRectangleDash } from './utils/geometry/getRoundedRectangleDash'
export { getSelectionMode } from './utils/selection'
export { getWireEditModalityFromEvent } from './utils/wires/getWireEditModalityFromEvent'
export { targetIsScrollable } from './utils/dom/targetIsScrollable'
export { applyFallbackIcon, getIconAsImage } from './utils/templates'
export { getFallbackPortTemplate } from './utils/templates/getGenericParameterDefinition'
export { getNodeTypeForTemplate } from './utils/templates/getNodeTypeForTemplate'
export { getWirePath } from './utils/wires/getWirePath'

export type { NodesAppStore } from './store/vanilla'
export type { NodesAppDispatch } from './store/dispatch'
export type * from './store/state'
export type { SelectionMode } from './utils/selection'
export type { NodePenNodeType } from './utils/templates/getNodeTypeForTemplate'
export type * from './types'
