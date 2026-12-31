import React, { useEffect, useState } from 'react'
import { createMenuController, Menu, MenuContent } from '@ui-sdk/react/menu'
import { useAnchor } from './useAnchor'
import { useCloseMenu } from './ActiveMenuContext'

type MenuBodyProps = {
  children: React.ReactNode
  position: {
    x: number
    y: number
  }
}

/** Keeps what you press in a menu from also being a shortcut of the editor. */
export const stopShortcuts = (e: React.KeyboardEvent): void => {
  if (e.key !== 'Escape') {
    e.stopPropagation()
  }
}

/** A press in the field or list that a menu item opened beside the menu. */
const isInPopup = (event?: Event): boolean => event?.target instanceof Element && !!event.target.closest('.np-menu')

export const MenuBody = ({ children, position }: MenuBodyProps) => {
  const close = useCloseMenu()
  const { anchor, container } = useAnchor(position)

  const [controller] = useState(() => createMenuController())

  // There is no button that opens this menu, so ask for the focus. Then the arrow keys work at once.
  useEffect(() => {
    controller.open({ focus: 'popup' })
  }, [controller])

  return (
    <Menu
      controller={controller}
      // Not modal, so that a press on the canvas closes the menu and still does what it always does.
      modal={false}
      onOpenChange={(isOpen, details) => {
        if (isOpen) {
          return
        }

        if (details.reason === 'focus-out' || details.reason === 'window-blur' || isInPopup(details.event as Event | undefined)) {
          details.cancel()
          return
        }

        close()
      }}
    >
      <MenuContent
        className="np-menu"
        anchor={anchor}
        container={container}
        side="bottom"
        align="start"
        sideOffset={0}
        aria-label="Actions"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onKeyDown={stopShortcuts}
      >
        {children}
      </MenuContent>
    </Menu>
  )
}
