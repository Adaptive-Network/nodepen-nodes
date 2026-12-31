import { diceDistance } from '@adaptive-network/nodepen-core'
import type { NodeTemplate, TemplateMatch } from '@adaptive-network/nodepen-core'

/** How different a name can be from what you typed, from 0 (the same) to 1. */
const MAX_DISTANCE = 0.7

// @lat: [[popups#Search]]
/** The components that fit a search best: first those with exactly that keyword, then by name. */
export const searchTemplates = (templates: NodeTemplate[], query: string, limit = 4): NodeTemplate[] => {
    const text = query.toLowerCase()

    const byKeyword = templates.filter(({ keywords }) => keywords.some((keyword) => keyword.toLowerCase() === text))

    const byName = templates
        .map((template) => ({
            template,
            distance: Math.min(
                diceDistance(template.name.toLowerCase(), text),
                diceDistance(template.nickName.toLowerCase(), text)
            ),
        }))
        .filter(({ distance }) => distance <= MAX_DISTANCE)
        .sort((a, b) => a.distance - b.distance)
        .map(({ template }) => template)

    return [...new Set([...byKeyword, ...byName])].slice(0, limit)
}

const VERBS = {
    addition: ['Add', 'Add'],
    subtraction: ['Subtract', 'Subtract'],
    multiplication: ['Multiply', 'Multiply by'],
    division: ['Divide', 'Divide by'],
} as const

/** Says what a shortcut such as `0<5<10` will add. */
export const describeShortcut = (match: TemplateMatch): string => {
    switch (match.type) {
        case 'panel':
            return match.config.textContent ? `A panel that says: ${match.config.textContent}` : 'An empty panel'
        case 'number-slider': {
            const { min, max, precision } = match.config

            return `Value: ${match.value} - Domain: ${min} to ${max} - Precision: ${precision}`
        }
        case 'point':
            return `Coordinates: ${match.value.join(', ')}`
        default: {
            const [verb, verbBy] = VERBS[match.type]

            return match.value ? `${verbBy} ${match.value}` : `${verb} two numbers`
        }
    }
}
