import { store } from '@core/store/vanilla'
import type * as NodePen from '@core/types'
import { CLUSTER_TEMPLATE } from '../clusters/clusterTemplate'

export const tryGetTemplate = (templateId: string): NodePen.NodeTemplate | undefined => {
    if (templateId === 'cluster') {
        return {
            ...CLUSTER_TEMPLATE,
            inputs: [],
            outputs: []
        }
    }

    return store.getState().templates[templateId]
}
