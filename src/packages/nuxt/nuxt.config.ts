import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../../../dist', import.meta.url))
const components = fileURLToPath(new URL('./app/components', import.meta.url))

// The layer uses the built package in the root's dist folder, so run `npm run build` there first.
export default defineNuxtConfig({
    alias: {
        '@nodepen/nodes/core': `${dist}/core.mjs`,
        '@nodepen/nodes/model': `${dist}/model.mjs`,
        '@nodepen/nodes/theme.css': `${dist}/theme.css`,
    },
    // Folders are only for finding things: `nodes/NodePenPanel.vue` is still `<NodePenPanel>`.
    components: [{ path: components, pathPrefix: false }],
    // UI SDK's few styles go first, so that the theme's win.
    css: ['@ui-sdk/core/layer.css', '@nodepen/nodes/theme.css'],
    vite: {
        server: { fs: { allow: [dist] } },
    },
})
