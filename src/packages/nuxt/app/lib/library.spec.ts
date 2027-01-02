import { describe, expect, it } from 'vitest'
import type { NodeTemplate } from '@adaptive-network/nodepen-core'
import { getLibraries } from './library'

const template = (name: string, category: string, subcategory: string, keywords: string[] = []) =>
    ({ guid: name, name, nickName: name, category, subcategory, keywords, inputs: [], outputs: [] }) as unknown as NodeTemplate

const templates = [
    template('Scatter', 'Anemone', ''),
    template('Addition', 'Maths', 'Operators', ['plus']),
    template('Series', 'Sets', 'Sequence'),
    template('Sine', 'Maths', 'Trig'),
    template('Division', 'Maths', 'Operators'),
    template('Circle', 'Params', 'Geometry'),
]

const summary = (query?: string) => getLibraries(templates, query).map(({ name, count, sections }) => [
    name, count, sections.map(({ name, templates }) => [name, templates.map(({ name }) => name)]),
])

// @lat: [[tests#Nuxt layer#Libraries follow Grasshopper]]
describe('getLibraries', () => {
    it("has Grasshopper's tabs in its own order, and then those of plugins", () => {
        expect(summary()).toEqual([
            ['Params', 1, [['Geometry', ['Circle']]]],
            ['Maths', 3, [['Operators', ['Addition', 'Division']], ['Trig', ['Sine']]]],
            ['Sets', 1, [['Sequence', ['Series']]]],
            ['Anemone', 1, [['Other', ['Scatter']]]],
        ])
    })

    it('finds components by a part of their name or keywords', () => {
        expect(summary(' PLU')).toEqual([['Maths', 1, [['Operators', ['Addition']]]]])
        expect(summary('nothing')).toEqual([])
    })
})
