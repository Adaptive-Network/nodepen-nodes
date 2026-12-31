
import React, { useCallback } from 'react'
import type * as NodePen from '@adaptive-network/nodepen-core/types'
import { useStore } from '$'
import { COLORS, getColorSwatchPortTemplate } from '@adaptive-network/nodepen-core'
import { PortTypeIcon } from '@/components/icons'
import { useNodeInternalState } from '../../context/node-state'

type ColorSwatchIconProps = {
    node: NodePen.DocumentNode,
    template: NodePen.NodeTemplate
}

export const ColorSwatchIcon = ({ node, template }: ColorSwatchIconProps) => {
    const { position } = useNodeInternalState()

    const { typeName } = getColorSwatchPortTemplate(template, 'input')

    const { x, y } = position

    return <PortTypeIcon position={{ x: x + 11, y: y + 6 }} typeName={typeName as NodePen.DataTreeValueType} />
}