import { useDocumentRef, useImperativeEvent } from '@/hooks'
import { handleHotkeyDown, handleHotkeyUp } from '@core/store/hotkeys'

export const useGlobalHotkeys = () => {
    const documentRef = useDocumentRef()

    useImperativeEvent(documentRef, 'keydown', handleHotkeyDown)
    useImperativeEvent(documentRef, 'keyup', handleHotkeyUp)
}
