import { describe, expect, it } from 'vitest'
import type { NodeTemplate } from '@adaptive-network/nodepen-core'
import { searchTemplates } from './search'

const template = (name: string, nickName: string, keywords: string[] = []) => ({ name, nickName, keywords }) as unknown as NodeTemplate

const templates = [
    template('Addition', 'A+B', ['add', 'plus']),
    template('Additions', 'Adds'),
    template('Circle', 'Cir'),
    template('Point', 'Pt', ['Addition']),
]

const names = (query: string, limit?: number) => searchTemplates(templates, query, limit).map(({ name }) => name)

describe('searchTemplates', () => {
    it('puts an exact keyword first, whatever its case', () => {
        expect(names('ADDITION')[0]).toBe('Point')
    })

    it('then lists names, closest first, and nothing twice', () => {
        expect(names('addition')).toEqual(['Point', 'Addition', 'Additions'])
        expect(names('plus')).toEqual(['Addition'])
    })

    it('finds a nickname', () => {
        expect(names('cir')).toContain('Circle')
    })

    it('leaves out names that are too different, and stops at the limit', () => {
        expect(names('zzzz')).toEqual([])
        expect(names('addition', 1)).toHaveLength(1)
    })
})
