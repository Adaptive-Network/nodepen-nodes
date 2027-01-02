import { isTemplateVisible } from '@adaptive-network/nodepen-core'
import type { NodeTemplate } from '@adaptive-network/nodepen-core'

export type LibrarySection = { name: string; templates: NodeTemplate[] }
/** One of Grasshopper's tabs, or that of a plugin. */
export type Library = { name: string; count: number; sections: LibrarySection[] }

/** Grasshopper's own tabs, in its own order. Those of plugins come after them. */
const TABS = ['params', 'maths', 'sets', 'vector', 'curve', 'surface', 'mesh', 'intersect', 'transform', 'display']
const OTHER = 'Other'

const getRank = (name: string): number => {
    const index = TABS.indexOf(name.toLowerCase())

    return index < 0 ? TABS.length : index
}

const groupBy = (templates: NodeTemplate[], getName: (template: NodeTemplate) => string): [string, NodeTemplate[]][] => {
    const groups = new Map<string, NodeTemplate[]>()

    for (const template of templates) {
        const name = getName(template) || OTHER

        groups.set(name, [...(groups.get(name) ?? []), template])
    }

    return [...groups]
}

// @lat: [[nuxt-layer#Side panels#Components]]
/** The components by library and section, and only those with `query` in their name or keywords. */
export const getLibraries = (templates: NodeTemplate[], query = ''): Library[] => {
    const text = query.trim().toLowerCase()
    const shown = templates.filter((template) =>
        isTemplateVisible(template)
        && [template.name, template.nickName, ...template.keywords].some((word) => word.toLowerCase().includes(text))
    )

    return groupBy(shown, ({ category }) => category)
        .map(([name, templates]) => ({
            name,
            count: templates.length,
            sections: groupBy(templates, ({ subcategory }) => subcategory).map(([name, templates]) => ({ name, templates })),
        }))
        .sort((a, b) => getRank(a.name) - getRank(b.name) || a.name.localeCompare(b.name))
}
