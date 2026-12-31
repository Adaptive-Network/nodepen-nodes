import React, { useRef } from 'react'
import { MenuItem } from '@ui-sdk/react/menu'

type MenuButtonProps = {
  icon: React.ReactNode
  label: string
  isSelected?: boolean
  /** Gets the item, for what opens beside it. */
  action: (element: HTMLElement) => void
}

export const MenuButton = ({ icon, label, isSelected = false, action }: MenuButtonProps) => {
  const itemRef = useRef<HTMLDivElement>(null)

  return (
    <MenuItem
      ref={itemRef}
      className="np-menu-item"
      data-checked={isSelected || undefined}
      // The actions close the menu themselves, or leave it open beside a field.
      closeOnSelect={false}
      onSelect={() => {
        if (itemRef.current) {
          action(itemRef.current)
        }
      }}
    >
      <span className="np-menu-icon">{icon}</span>
      <span className="np-menu-label">{label}</span>
    </MenuItem>
  )
}
