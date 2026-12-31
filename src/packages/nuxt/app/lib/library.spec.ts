import { describe, expect, it } from 'vitest'
import { COMPONENTS } from '@adaptive-network/nodepen-core'
import type { NodeTemplate } from '@adaptive-network/nodepen-core'
import { getComponentLibrary, getParameterLibrary } from './library'

const template = (name: string, category: string, subcategory: string, guid = name) =>
    ({ guid, name, nickName: name, category, subcategory, keywords: [], inputs: [], outputs: [] }) as unknown as NodeTemplate

const templates = [
    template('Addition', 'Maths', 'Operators'),
    template('Series', 'Sets', 'Sequence'),
    template('Sine', 'Maths', 'Trig'),
    template('Division', 'Maths', 'Operators'),
    template('Circle', 'Params', 'Geometry'),
    template('Number', 'Params', 'Primitive'),
    template('Number Slider', 'Params', 'Input', COMPONENTS.GH.NUMBER_SLIDER),
    template('Timer', 'Params', 'Util'),
]

describe('getComponentLibrary', () => {
    it('sorts components by category and subcategory, without the parameters', () => {
        const library = [...getComponentLibrary(templates)].map(([category, sections]) => [
            category,
            sections.map(({ name, templates }) => [name, templates.map(({ name }) => name)]),
        ])

        expect(library).toEqual([
            ['Maths', [['Operators', ['Addition', 'Division']], ['Trig', ['Sine']]]],
            ['Sets', [['Sequence', ['Series']]]],
        ])
    })
})

describe('getParameterLibrary', () => {
    it('has the three kinds of parameters, and leaves out the rest', () => {
        const library = getParameterLibrary(templates).map(({ name, templates }) => [name, templates.map(({ name }) => name)])

        expect(library).toEqual([['Geometry', ['Circle']], ['Primitives', ['Number']], ['Special', ['Number Slider']]])
    })

    it('leaves out a section with nothing in it', () => {
        expect(getParameterLibrary([templates[0]!])).toEqual([])
    })
})
