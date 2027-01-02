import { handleHotkeyDown, handleHotkeyUp } from '@adaptive-network/nodepen-core'
import { useDocumentEvent } from '../lib/useDocumentEvent'

const isBusy = ({ key, target }: KeyboardEvent): boolean =>
    target instanceof Element
    && ((target instanceof HTMLElement && target.isContentEditable)
        || !!target.closest('input, textarea, select, [role="menu"], [role="dialog"], .np-overlay')
        // These keys press the button.
        || (!!target.closest('button') && (key === 'Enter' || key === ' ')))

/** The same shortcuts as the React version, anywhere on the page except in a form field, menu, dialog or overlay. */
export function useNodesHotkeys() {
    useDocumentEvent('keydown', (e) => {
        if (isBusy(e)) {
            return
        }

        if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) {
            // Select every node, and not the text on the page.
            e.preventDefault()
        }

        handleHotkeyDown(e)
    })
    useDocumentEvent('keyup', handleHotkeyUp)
}
