import type * as NodePen from '@core/types'

// Some templates in the library should be available but not visible
export const isTemplateVisible = (template: NodePen.NodeTemplate): boolean => {
    return !template.isObsolete && !template.isHidden
}
