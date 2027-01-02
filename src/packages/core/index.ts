/**
 * The framework-neutral half of NodePen: document state, the actions that change it, and
 * the layout maths. The React components and the Nuxt layer both sit on top of this.
 *
 * Nothing reachable from here may import React. `npm run check:core` checks this.
 */

// @lat: [[architecture#Shared core]]
export { store } from './store/vanilla'
export { rafBatcher } from './store/rafBatcher'
export { handleHotkeyDown, handleHotkeyUp } from './store/hotkeys'
export { internalCallbacksRef } from './store/internalCallbacksRef'
export { saveDocument } from './store/utils/saveDocument'
export * from './store/utils'
export { clearMenus } from './store/utils/clearMenus'
export { syncPresence } from './store/utils/syncPresence'
export * from './utils'
export * from './theme/theme'
export { PORT_TYPE_GLYPHS } from './theme/portTypeGlyphs'

export { initialState } from './store/state'
export { CAMERA, COLORS, COMPONENTS, DEFAULT_DOCUMENT_PREFERENCES, DIMENSIONS, getLanguageDocumentPreferences, KEYS, LANGUAGE_DOCUMENT_PREFERENCES, PARAMS, STYLES } from './constants'
export { createEmptyCluster } from './utils/clusters/createEmptyCluster'
export { getClusterByNodeInstanceId } from './utils/clusters/getClusterForNode'
export * from './utils/color'
export { getDataTreeSummary, getDataTreeValueString, tryCreateSingleValue, tryGetSingleValue } from './utils/data-trees'
export { getLabelTextRoom } from './utils/node-dimensions/getLabelWidth'
export { getNodeExtents } from './utils/node-dimensions'
export { getGradientControlAreaExtents } from './utils/node-dimensions/getGradientDimensions'
export * from './utils/nodes/getControlConfigs'
export { getGradientColorAtPosition } from './utils/color/getGradientColorAtPosition'
export { getNumberSliderConfig } from './utils/nodes/getNumberSliderConfig'
export { getProvisionalId } from './utils/nodes/getProvisionalId'
export { getRoundedRectangleDash } from './utils/geometry/getRoundedRectangleDash'
export { getLine } from './utils/geometry/lines/getLine'
export { getSquareIntersection } from './utils/geometry/lines/getSquareIntersection'
export { getLeftRoundedRectanglePath } from './utils/geometry'
export { deepEqual, newGuid } from './utils/common'
export {
    applyInstructions,
    findInstructionNodes,
    findInstructionPort,
    findInstructionWire,
    getInstructionNames,
    getInstructionNodes,
    getInstructionsBetween,
    getInstructionText,
    getNextInstruction,
    isInstructionDone,
} from './utils/instructions/instructions'
export type { InstructionNames, InstructionNodes } from './utils/instructions/instructions'
export { getLanguageLabel } from './utils/documents/getLanguageLabel'
export { getArrangedPositions } from './utils/layout/getArrangedPositions'
export { getPortContextMenuKey } from './utils/keys/getPortContextMenuKey'
export { distance, getRandomInteger } from './utils/numerics'
export { getRandomFloat, pickRandomItem } from './utils/numerics/random'
export { getPresenceDrag } from './utils/presence/getPresenceDrag'
export { getPortDirection } from './utils/ports/getPortDirection'
export { getDomainParameter, getDomainValue, remap } from './utils/numerics/domain'
export { getPortConnections } from './utils/ports/getPortConnections'
export { getNodePortTemplate } from './utils/ports/getNodePortTemplate'
export { getPortTemplate } from './utils/ports/getPortTemplate'
export { getPortTemplateFromConfiguration } from './utils/ports/getPortTemplateFromConfiguration'
export { getSelectionMode } from './utils/selection'
export { getWireEditModalityFromEvent } from './utils/wires/getWireEditModalityFromEvent'
export { isCtrl } from './utils/dom/isCtrl'
export { targetIsChildOf } from './utils/dom/targetIsChildOf'
export { targetIsScrolling } from './utils/dom/targetIsScrolling'
export { fitText } from './utils/dom/fitText'
export { watchTextLength } from './utils/dom/watchTextLength'
export { targetIsScrollable } from './utils/dom/targetIsScrollable'
export { applyFallbackIcon, getIconAsImage } from './utils/templates'
export { createShortcutInstance } from './utils/templates/createShortcutInstance'
export {
    getBooleanTogglePortTemplate,
    getColorSwatchPortTemplate,
    getFallbackPortTemplate,
    getGenericParameterPortTemplate,
    getGraphMapperPortTemplate,
    getMDSliderPortTemplate,
    getNumberSliderPortTemplate,
    getPanelPortTemplate,
    getRelayPortTemplate,
    getValueListPortTemplate,
} from './utils/templates/getGenericParameterDefinition'
export { getNodeTypeForTemplate, isReadOnlyPanel } from './utils/templates/getNodeTypeForTemplate'
export { getScriptNodeLanguage } from './utils/templates/getScriptNodeLanguage'
export { isLocked } from './utils/templates/isLocked'
export { isTemplateVisible } from './utils/templates/isTemplateVisible'
export { tryGetTemplate } from './utils/templates/tryGetTemplate'
export { tryMatchTextSearch } from './utils/templates/tryMatchTextSearch'
export { getWirePath } from './utils/wires/getWirePath'
export { diceCoefficient } from './utils/templates/diceCoefficient'
export { diceDistance } from './utils/templates/diceDistance'

export type { NodesAppStore } from './store/vanilla'
export type { NodesAppDispatch } from './store/dispatch'
export type * from './store/state'
export type { PortConnection } from './utils/ports/getPortConnections'
export type { SelectionMode } from './utils/selection'
export type { NodePenNodeType } from './utils/templates/getNodeTypeForTemplate'
export type { TemplateMatch } from './utils/templates/tryMatchTextSearch'
export type * from './types'
export type * from './types/overlay'
export type { InterfacePanelTarget } from './types/Interface'
