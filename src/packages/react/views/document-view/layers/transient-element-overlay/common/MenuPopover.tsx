import React, { useEffect, useState } from 'react'
import { Popover, PopoverContent } from '@ui-sdk/react/popover'
import { useAnchor } from './useAnchor'
import { useCloseMenu } from './ActiveMenuContext'
import { stopShortcuts } from './MenuBody'

type MenuPopoverProps = {
  children: React.ReactNode
  position: {
    x: number
    y: number
  }
  label: string
  className?: string
  align?: 'start' | 'center'
  sideOffset?: number
}

/** A popup with a field in it. The focus goes to the field. */
export const MenuPopover = ({ children, position, label, className = 'np-menu', align = 'start', sideOffset = 0 }: MenuPopoverProps) => {
  const close = useCloseMenu()
  const { anchor, container } = useAnchor(position)

  // UI SDK moves the focus into a popup when it opens, but not into one that is open from the start.
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setIsOpen(true)
  }, [])

  return (
    <Popover open={isOpen} onOpenChange={(isOpen) => isOpen || close()}>
      <PopoverContent
        className={className}
        anchor={anchor}
        container={container}
        side="bottom"
        align={align}
        sideOffset={sideOffset}
        aria-label={label}
        initialFocus="input"
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onKeyDown={stopShortcuts}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
