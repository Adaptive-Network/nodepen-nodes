import {
    COMPONENTS,
    getColorSwatchConfig,
    getDataTreeSummary,
    getDataTreeValueString,
    getNodeTypeForTemplate,
    getNumberSliderConfig,
    getValueListConfig,
    PARAMS,
    rgbToHex,
    tryGetSingleValue,
    tryGetTemplate,
} from '@adaptive-network/nodepen-core'
import type { BooleanToggleConfig, DataTree, DocumentNode, NodesAppState } from '@adaptive-network/nodepen-core'
import { getPortText } from './portLabel'

export type ControlEditor = 'slider' | 'options' | 'toggle' | 'color' | 'boolean' | 'text' | 'geometry' | 'file'

const TEXT_TYPES = ['number', 'integer', 'text', 'string']

/** What a port holds now: what the solution made of it, or else what the user set. */
export const getPortValues = ({ document, solution }: NodesAppState, nodeId: string, portId: string): DataTree | null =>
    solution.data?.nodeSolutionData?.[nodeId]?.portSolutionData?.[portId]?.dataTree
    ?? document.nodes[nodeId]?.values[portId]
    ?? null

/** The type of the value in a port, such as `number`. */
export const getControlType = (state: NodesAppState, nodeId: string, portId: string): string => {
    const node = state.document.nodes[nodeId]

    if (node?.templateId === COMPONENTS.GH.FILE_PATH) {
        return 'file'
    }

    if (node && getNodeTypeForTemplate(tryGetTemplate(node.templateId)) === 'value-list') {
        return 'text'
    }

    const type = tryGetSingleValue(getPortValues(state, nodeId, portId) ?? undefined)?.type

    // Geometry that you picked is a reference, which says nothing about what it is.
    if (type && type !== 'reference') {
        return type
    }

    return getPortText(state, nodeId, portId, node && portId in node.inputs ? 'input' : 'output')?.typeName ?? 'data'
}

/** How the user can change an input, or null when the value can only be read. */
export const getControlEditor = (node: DocumentNode, type: string): ControlEditor | null => {
    switch (getNodeTypeForTemplate(tryGetTemplate(node.templateId))) {
        case 'number-slider':
            return 'slider'
        case 'value-list':
            return 'options'
        case 'boolean-toggle':
            return 'toggle'
        case 'color-swatch':
            return 'color'
    }

    if (type === 'boolean' || type === 'file') {
        return type
    }

    if (TEXT_TYPES.includes(type)) {
        return 'text'
    }

    return (PARAMS.GEOMETRY as readonly string[]).includes(type) ? 'geometry' : null
}

const toWord = (value: unknown): string => (String(value).toLowerCase() === 'true' ? 'True' : 'False')

/** The value as text. It is empty when there is none. */
export const getControlText = (node: DocumentNode, values: DataTree | null, editor: ControlEditor | null): string => {
    const value = tryGetSingleValue(values ?? undefined)

    switch (editor) {
        case 'slider':
            return Number.parseFloat(value?.value ?? '0').toFixed(getNumberSliderConfig(node).precision)
        case 'options':
            return getValueListConfig(node).items.find(({ isSelected }) => isSelected)?.name ?? ''
        case 'toggle':
            return toWord((node.nodeConfiguration as BooleanToggleConfig | undefined)?.value)
        case 'color':
            return rgbToHex(getColorSwatchConfig(node))
    }

    if (!values?.stats?.valueCount) {
        return ''
    }

    if (values.stats.valueCount > 1) {
        return getDataTreeSummary(values)
    }

    return editor === 'boolean' ? toWord(value?.value ?? value?.description) : getDataTreeValueString(value)
}
