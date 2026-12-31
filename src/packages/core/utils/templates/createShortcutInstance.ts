import type * as NodePen from '@core/types'
import { createSingleValue } from '../data-trees/createSingleValue'
import { createInstance } from './createInstance'
import type { TemplateMatch } from './tryMatchTextSearch'

/** Creates the node that a search shortcut describes, such as `0<5<10` for a slider. */
export const createShortcutInstance = (
    match: TemplateMatch,
    template: NodePen.NodeTemplate,
    preferences?: NodePen.DocumentPreferences
): NodePen.DocumentNode => {
    switch (match.type) {
        case 'panel': {
            const node = createInstance(template)
            node.nodeConfiguration = match.config

            if (match.config.textContent?.length && match.config.textContent.length < 8) {
                node.dimensions.width = 100
                node.dimensions.height = 40
                if ('input' in node.inputs) {
                    node.anchors['input'] = {
                        dx: 0,
                        dy: node.dimensions.height / 2
                    }
                }
                node.anchors['output'] = {
                    dx: node.dimensions.width,
                    dy: node.dimensions.height / 2
                }
            }

            return node
        }
        case 'point': {
            const node = createInstance(template)
            const [x, y, z] = match.value

            node.values['input'] = createSingleValue(`${x},${y},${z}`, 'point')

            return node
        }
        case 'number-slider': {
            const node = createInstance(template)
            node.values['input'] = createSingleValue(match.value, 'number')
            node.nodeConfiguration = match.config

            return node
        }
        case 'addition':
        case 'subtraction':
        case 'multiplication':
        case 'division': {
            const node = createInstance(template, preferences)

            if (match.value) {
                const inputInstanceId = Object.entries(node.inputs).find(([, i]) => i === 1)?.[0]

                if (!inputInstanceId) {
                    console.log('🐍 Could not find input param for math component!')
                    return node
                }

                node.values[inputInstanceId] = createSingleValue(match.value, 'number')
            }

            return node
        }
    }
}
