import type * as NodePen from '@core/types'
import { getNodeTypeForTemplate } from '../templates/getNodeTypeForTemplate'
import { getBooleanTogglePortTemplate, getColorSwatchPortTemplate, getFallbackPortTemplate, getGenericParameterPortTemplate, getGraphMapperPortTemplate, getMDSliderPortTemplate, getNumberSliderPortTemplate, getPanelPortTemplate, getRelayPortTemplate, getValueListPortTemplate } from '../templates/getGenericParameterDefinition'
import { getNodePortTemplate } from './getNodePortTemplate'
import { getPortTemplateFromConfiguration } from './getPortTemplateFromConfiguration'

export type PortReference = {
    nodeInstanceId: string
    portInstanceId: string
    direction: 'input' | 'output'
}

export const getPortTemplate = (document: NodePen.Document, templates: NodePen.NodeTemplate[], ref: PortReference): NodePen.PortTemplate => {
    const { nodeInstanceId, portInstanceId, direction } = ref

    const node = document.nodes[nodeInstanceId]
    const nodeTemplate = templates.find((template) => template.guid === node.templateId)
    const nodeType = getNodeTypeForTemplate(nodeTemplate)

    if (!nodeTemplate) {
        // i.e. clusters
        return getPortTemplateFromConfiguration(node, portInstanceId, direction) ?? getFallbackPortTemplate(nodeTemplate!, direction, 0)
    }

    switch (nodeType) {
        case 'generic-node':
        case 'expression':
        case 'script':
        case 'color-gradient': {
            return getNodePortTemplate(node, nodeTemplate, portInstanceId, direction)
                ?? getFallbackPortTemplate(nodeTemplate, direction, node[`${direction}s`][portInstanceId])
        }
        case 'generic-parameter': {
            return getGenericParameterPortTemplate(nodeTemplate, direction)
        }
        case 'number-slider': {
            return getNumberSliderPortTemplate(nodeTemplate)
        }
        case 'md-slider': {
            return getMDSliderPortTemplate(nodeTemplate, direction)
        }
        case 'graph-mapper': {
            return getGraphMapperPortTemplate(nodeTemplate, direction)
        }
        case 'panel': {
            return getPanelPortTemplate(nodeTemplate, direction)
        }
        case 'value-list': {
            return getValueListPortTemplate(nodeTemplate, direction)
        }
        case 'boolean-toggle': {
            return getBooleanTogglePortTemplate(nodeTemplate, direction)
        }
        case 'color-swatch': {
            return getColorSwatchPortTemplate(nodeTemplate, direction)
        }
        case 'relay': {
            return getRelayPortTemplate(nodeTemplate, direction)
        }
        case 'unknown':
        default: {
            return getFallbackPortTemplate(nodeTemplate, direction, 0)
        }
    }
}