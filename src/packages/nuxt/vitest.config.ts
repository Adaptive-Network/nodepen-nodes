import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    resolve: {
        alias: { '@nodepen/nodes/core': fileURLToPath(new URL('../../../dist/core.mjs', import.meta.url)) },
    },
    test: { include: ['app/**/*.spec.ts'] },
})
