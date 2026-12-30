import React from 'react'
import { Dialog as DialogRoot, DialogBackdrop, DialogContent } from '@ui-sdk/react/dialog'
import { useStore } from '$'

type DialogProps = {
    title?: string
    children: React.ReactNode
    onClose: () => void
}

/** Holds the focus, and closes on Escape and on a press outside. */
export const Dialog = ({ title = 'Settings', onClose, children }: DialogProps) => {
    const container = useStore((state) => state.registry.dialogRoot).current ?? undefined

    // Without this, the canvas would also react to what happens in the dialog, which React renders inside a node.
    const stop = (e: React.SyntheticEvent): void => e.stopPropagation()

    return (
        <DialogRoot open onOpenChange={(isOpen) => isOpen || onClose()} container={container}>
            <DialogBackdrop className="np-dialog-backdrop np-pointer-events-auto" onPointerDown={stop} onDoubleClick={stop} />
            <DialogContent
                className="np-dialog np-dialog-frame np-pointer-events-auto"
                aria-label={title}
                onPointerDown={stop}
                onPointerUp={stop}
                onDoubleClick={stop}
                onContextMenu={stop}
            >
                {children}
            </DialogContent>
        </DialogRoot>
    )
}
