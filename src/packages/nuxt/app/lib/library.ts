import { COMPONENTS, isTemplateVisible } from '@adaptive-network/nodepen-core'
import type { NodeTemplate } from '@adaptive-network/nodepen-core'

export type LibrarySection = { name: string; templates: NodeTemplate[] }

const isParameter = ({ category }: NodeTemplate): boolean => category.toLowerCase() === 'params'

const SPECIAL: string[] = [
    COMPONENTS.GH.BOOLEAN_TOGGLE,
    COMPONENTS.GH.NUMBER_SLIDER,
    COMPONENTS.GH.PANEL,
    COMPONENTS.GH.VALUE_LIST,
    COMPONENTS.GHZ.BOOLEAN_TOGGLE,
    COMPONENTS.GHZ.NUMBER_SLIDER,
    COMPONENTS.GHZ.TEXT_INPUT,
    COMPONENTS.GHZ.VALUE_LIST,
]

/** The components by category and then by subcategory. Parameters have a library of their own. */
export const getComponentLibrary = (templates: NodeTemplate[]): Map<string, LibrarySection[]> => {
    const library = new Map<string, LibrarySection[]>()

    for (const template of templates) {
        if (isParameter(template) || !isTemplateVisible(template)) {
            continue
        }

        const sections = library.get(template.category) ?? []
        const section = sections.find(({ name }) => name === template.subcategory)

        if (section) {
            section.templates.push(template)
        } else {
            sections.push({ name: template.subcategory, templates: [template] })
        }

        library.set(template.category, sections)
    }

    return library
}

export const getParameterLibrary = (templates: NodeTemplate[]): LibrarySection[] => {
    const parameters = templates.filter((template) => isParameter(template) && isTemplateVisible(template))

    return [
        { name: 'Geometry', templates: parameters.filter(({ subcategory }) => subcategory === 'Geometry') },
        { name: 'Primitives', templates: parameters.filter(({ subcategory }) => subcategory === 'Primitive') },
        { name: 'Special', templates: parameters.filter(({ guid }) => SPECIAL.includes(guid)) },
    ].filter(({ templates }) => templates.length > 0)
}
