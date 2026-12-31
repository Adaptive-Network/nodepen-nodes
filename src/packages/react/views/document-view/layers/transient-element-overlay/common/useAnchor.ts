import { useStore } from '$'

type Position = { x: number; y: number }

// @lat: [[popups#Where popups render]]
/**
 * Popups are positioned in the window and the store positions them in the editor. They render inside
 * the editor, so that variables you set around it still reach them.
 */
export const useAnchor = ({ x, y }: Position): { anchor: Position; container: HTMLElement | undefined } => {
    const root = useStore((state) => state.registry.canvasRoot).current

    const { left, top } = root?.getBoundingClientRect() ?? { left: 0, top: 0 }

    return { anchor: { x: x + left, y: y + top }, container: root ?? undefined }
}
