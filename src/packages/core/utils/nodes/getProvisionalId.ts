import type * as NodePen from '@core/types'

export const getProvisionalId = (nodeInstanceId: string): string => {
    return `provisional-${nodeInstanceId}`
}