import { store } from '@core/store/vanilla'

export const isLocked = (templateId: string): boolean => {
    return store.getState().templates[templateId]?.isLocked ?? false
}
