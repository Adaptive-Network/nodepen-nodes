import { describe, expect, it } from 'vitest'
import { parseDomain, toText } from './domain'

describe('parseDomain', () => {
    const fallback = { min: 0, max: 10 }

    it('reads both numbers', () => {
        expect(parseDomain({ min: '-2.5', max: '4' }, fallback)).toEqual({ min: -2.5, max: 4 })
    })

    it('swaps them when they are the wrong way round', () => {
        expect(parseDomain({ min: '20', max: '-5' }, fallback)).toEqual({ min: -5, max: 20 })
    })

    it('keeps the old number when the text is not one', () => {
        expect(parseDomain({ min: 'abc', max: '' }, fallback)).toEqual(fallback)
    })
})

it('writes a range as text', () => {
    expect(toText({ min: 0, max: 1.5 }, (value) => value.toFixed(2))).toEqual({ min: '0.00', max: '1.50' })
})
