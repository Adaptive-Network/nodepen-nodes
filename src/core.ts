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
export { PORT_TYPE_GLYPHS } from './theme/portTypeGlyphs'

export { initialState } from './store/state'
export { CAMERA, DEFAULT_DOCUMENT_PREFERENCES, DIMENSIONS, getLanguageDocumentPreferences, PARAMS } from './constants'
export { getClusterByNodeInstanceId } from './utils/clusters/getClusterForNode'
export { tryGetSingleValue } from './utils/data-trees'
export { getNodeExtents } from './utils/node-dimensions'
export { getGradientControlAreaExtents } from './utils/node-dimensions/getGradientDimensions'
export * from './utils/nodes/getControlConfigs'
export { getNumberSliderConfig } from './utils/nodes/getNumberSliderConfig'
export { getProvisionalId } from './utils/nodes/getProvisionalId'
export { getRoundedRectangleDash } from './utils/geometry/getRoundedRectangleDash'
export { getLine } from './utils/geometry/lines/getLine'
export { getSquareIntersection } from './utils/geometry/lines/getSquareIntersection'
export { getDomainParameter, getDomainValue } from './utils/numerics/domain'
export { getPortTemplateFromConfiguration } from './utils/ports/getPortTemplateFromConfiguration'
export { getSelectionMode } from './utils/selection'
export { getWireEditModalityFromEvent } from './utils/wires/getWireEditModalityFromEvent'
export { targetIsScrollable } from './utils/dom/targetIsScrollable'
export { applyFallbackIcon, getIconAsImage } from './utils/templates'
export { getFallbackPortTemplate, getGenericParameterPortTemplate } from './utils/templates/getGenericParameterDefinition'
export { getNodeTypeForTemplate, isReadOnlyPanel } from './utils/templates/getNodeTypeForTemplate'
export { getScriptNodeLanguage } from './utils/templates/getScriptNodeLanguage'
export { tryGetTemplate } from './utils/templates/tryGetTemplate'
export { getWirePath } from './utils/wires/getWirePath'

export type { NodesAppStore } from './store/vanilla'
export type { NodesAppDispatch } from './store/dispatch'
export type * from './store/state'
export type { SelectionMode } from './utils/selection'
export type { NodePenNodeType } from './utils/templates/getNodeTypeForTemplate'
export type * from './types'
