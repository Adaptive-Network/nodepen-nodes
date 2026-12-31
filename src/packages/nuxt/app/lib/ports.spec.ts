import { describe, expect, it } from 'vitest'
import type { DocumentNode, NodeTemplate, PortConfiguration } from '@adaptive-network/nodepen-core'
import { getPorts } from './ports'

const template = { inputs: [{ name: 'Curve' }, { name: 'Number' }, { name: 'Point' }], outputs: [] } as unknown as NodeTemplate

const getNames = (configurations: Record<string, Partial<PortConfiguration>>) => {
    const inputs = Object.fromEntries(Object.keys(configurations).map((id, order) => [id, order]))
    const node = { inputs, outputs: {}, portConfigurations: configurations } as unknown as DocumentNode

    return getPorts(node, template).map((port) => port.template.name)
}

describe('getPorts', () => {
    it('describes a port by the template port that it came from', () => {
        expect(getNames({ a: {}, b: {} })).toEqual(['Curve', 'Number'])
        expect(getNames({ a: { templateIndex: 0 }, b: { templateIndex: 2 } })).toEqual(['Curve', 'Point'])
    })

    it('describes an added port by its own configuration', () => {
        expect(getNames({ a: { templateIndex: null, label: 'Rail' }, b: { templateIndex: 0 } })).toEqual(['Rail', 'Curve'])
    })
})
