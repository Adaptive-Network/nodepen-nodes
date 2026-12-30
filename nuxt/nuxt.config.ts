import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))

// The layer uses the built package in ../dist, so run `npm run build` in the repo root first.
export default defineNuxtConfig({
    alias: {
        '@nodepen/nodes/core': `${dist}/core.mjs`,
        '@nodepen/nodes/model': `${dist}/model.mjs`,
        '@nodepen/nodes/theme.css': `${dist}/theme.css`,
    },
    // UI SDK's few styles go first, so that the theme's win.
    css: ['@ui-sdk/core/layer.css', '@nodepen/nodes/theme.css'],
    vite: {
        server: { fs: { allow: [dist] } },
    },
})
