import type * as NodePen from '@core/types'
import { DIMENSIONS } from '@core/constants'
import { clamp } from '@core/utils/numerics'

/** Room for the text of a port's label. Doesn't depend on the font: `fitText` makes a wide one smaller. */
export const getLabelTextRoom = (label: string): number => label.length * 14

export const getLabelWidth = (
    portTemplate: NodePen.PortTemplate,
    portConfiguration: NodePen.PortConfiguration,
    useFullName = false,
    useTypeIcon = false
): number => {
    const labelText = portConfiguration.label ?? (useFullName ? portTemplate.name : portTemplate.nickName)
    const labelTextWidth = getLabelTextRoom(labelText)

    const flagBadgesWidth = portConfiguration.flags.length * DIMENSIONS.NODE_PORT_FLAG_SIZE + 3 * clamp(portConfiguration.flags.length - 1, 0, 10)

    const totalPadding = (portConfiguration.flags.length > 0 ? DIMENSIONS.NODE_INTERNAL_PADDING : 0) + DIMENSIONS.NODE_PORT_CHIP_SIZE + DIMENSIONS.NODE_INTERNAL_PADDING + 4

    const typeIconWidth = useTypeIcon ? DIMENSIONS.NODE_PORT_TYPE_ICON_SIZE + DIMENSIONS.NODE_INTERNAL_PADDING : 0

    const labelTotalWidth = labelTextWidth + flagBadgesWidth + totalPadding + typeIconWidth

    return labelTotalWidth
}
