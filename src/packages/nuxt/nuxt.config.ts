import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const { resolve } = createRequire(import.meta.url)
const components = fileURLToPath(new URL('./app/components', import.meta.url))

export default defineNuxtConfig({
    // Folders are only for finding things: `nodes/NodePenPanel.vue` is still `<NodePenPanel>`.
    components: [{ path: components, pathPrefix: false }],
    // UI SDK's few styles go first, so that the theme's win. Full paths, because Nuxt looks up names from the app.
    css: [resolve('@ui-sdk/core/layer.css'), resolve('@adaptive-network/nodepen-core/theme.css')],
})
