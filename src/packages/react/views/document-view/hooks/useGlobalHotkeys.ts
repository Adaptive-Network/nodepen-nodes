import { useDocumentRef, useImperativeEvent } from '@/hooks'
import { handleHotkeyDown, handleHotkeyUp } from '@adaptive-network/nodepen-core'

export const useGlobalHotkeys = () => {
    const documentRef = useDocumentRef()

    useImperativeEvent(documentRef, 'keydown', handleHotkeyDown)
    useImperativeEvent(documentRef, 'keyup', handleHotkeyUp)
}
