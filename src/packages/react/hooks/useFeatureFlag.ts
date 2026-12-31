import type * as NodePen from '@adaptive-network/nodepen-core/types'
import { useStore } from '$'

export const useFeatureFlag = (key: keyof NodePen.AppFeatures): boolean => {
    return useStore((state) => state.app.features[key] ?? false)
}