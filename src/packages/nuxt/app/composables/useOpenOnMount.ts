import { onMounted, shallowRef } from 'vue'
import type { ShallowRef } from 'vue'

/** UI SDK moves the focus into a popup when it opens, but not into one that is open from the start. */
export function useOpenOnMount(): Readonly<ShallowRef<boolean>> {
    const isOpen = shallowRef(false)

    onMounted(() => {
        isOpen.value = true
    })

    return isOpen
}
