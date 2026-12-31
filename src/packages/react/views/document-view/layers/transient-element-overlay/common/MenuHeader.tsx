import React from 'react'

type MenuHeaderProps = {
  icon: React.ReactNode
  label: string
}

export const MenuHeader = ({ icon, label }: MenuHeaderProps) => {
  return (
    <div className="np-menu-header">
      <span className="np-menu-icon">{icon}</span>
      <span className="np-menu-label">{label}</span>
    </div>
  )
}
