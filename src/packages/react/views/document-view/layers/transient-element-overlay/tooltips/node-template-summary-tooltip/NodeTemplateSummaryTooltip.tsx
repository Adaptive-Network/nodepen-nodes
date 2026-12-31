import React from 'react'
import type { TooltipConfiguration, NodeTemplateSummaryTooltipContext } from '@adaptive-network/nodepen-core'
import { MenuSection } from '../../common'
import { getIconAsImage, applyFallbackIcon } from '@adaptive-network/nodepen-core'
import { useTooltip } from '../hooks'
import { TooltipBody } from '../TooltipBody'

type NodeTemplateSummaryTooltipProps = {
  tooltipKey: string
  configuration: TooltipConfiguration
  context: NodeTemplateSummaryTooltipContext
}

export const NodeTemplateSummaryTooltip = ({ tooltipKey, configuration, context }: NodeTemplateSummaryTooltipProps) => {
  const { position } = configuration
  const { template } = context

  useTooltip(tooltipKey, configuration)

  return (
    <TooltipBody position={position}>
      <MenuSection title={template.name} icon={<img src={getIconAsImage(template)} onError={applyFallbackIcon} alt={template.name} />}>
        <p className="np-mt-1 np-mb-1 np-font-sans np-font-medium np-text-dark np-text-xs -np-translate-y-px">
          {template.description}
        </p>
      </MenuSection>
    </TooltipBody>
  )
}
