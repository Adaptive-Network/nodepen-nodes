import { COLORS } from '@adaptive-network/nodepen-core'
import React, { useCallback, useRef, useState, type ChangeEvent } from "react"

type MenuInputProps = {
    initialValue?: string
    valueType: string
    onSubmit: (value: string) => void
}

const MenuInputComponent = ({ initialValue, valueType, onSubmit }: MenuInputProps) => {
    const inputRef = useRef<HTMLInputElement | null>(null)

    const [isValid, setIsValid] = useState(true)

    const isInputValid = useCallback((val: string, valueType: string): boolean => {
        switch (valueType) {
            case 'text':
            case 'string': {
                return true
            }
            case 'boolean': {
                return ['true', 'false'].includes(val)
            }
            case 'number': {
                return /^[+-]?\d+(\.\d+)?$/.test(val)
            }
            case 'integer': {
                return /^[+-]?\d+$/.test(val)
            }
            default: {
                return false
            }
        }
    }, [])

    const handleSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        const el = inputRef.current

        if (!el) {
            return
        }

        if (!isInputValid(el.value, valueType)) {
            return
        }

        onSubmit(el.value)
    }, [isInputValid])

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        e.stopPropagation()
        const val = e.target.value
        setIsValid(isInputValid(val, valueType))
    }, [isInputValid])

    return (
        <form className="np-menu-form" onSubmit={handleSubmit}>
            <input
                ref={inputRef}
                defaultValue={initialValue}
                className="np-menu-input"
                placeholder={`Set ${valueType}...`}
                aria-label="Value"
                aria-invalid={!isValid || undefined}
                autoComplete="off"
                spellCheck={false}
                onChange={handleChange}
                onFocus={(e) => e.currentTarget.select()}
            />
            <button className="np-menu-submit" type="submit" aria-label="Save">
                <svg className="np-w-5 np-h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke={COLORS.DARK} vectorEffect="non-scaling-stroke">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
            </button>
        </form>
    )
}

export const MenuInput = React.memo(MenuInputComponent)
