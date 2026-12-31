import type * as NodePen from '@adaptive-network/nodepen-core/types'
import { useStore } from '$'

export const useFlag = (key: keyof NodePen.AppFlags): boolean => {
    return useStore((state) => state.app.flags[key] ?? false)
}