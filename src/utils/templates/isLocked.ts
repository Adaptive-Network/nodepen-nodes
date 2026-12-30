import { store } from '@/store/vanilla'

export const isLocked = (templateId: string): boolean => {
    return store.getState().templates[templateId]?.isLocked ?? false
}
