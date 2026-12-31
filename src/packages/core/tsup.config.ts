import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'tsup'

/** The theme for every version of the editor. The font files sit next to it, in `assets`. */
const THEME_FILES = ['fonts.css', 'tokens.css', 'parts.css', 'popups.css']

export default defineConfig({
    entry: ['index.ts', 'model.ts'],
    format: ['esm'],
    outExtension: () => ({ js: '.mjs', dts: '.d.mts' }),
    clean: true,
    dts: {
        entry: { index: 'index.ts', model: 'model.ts', types: 'types/index.ts' },
        // tsup can't find `@core/constants` with the relative paths in tsconfig.json.
        compilerOptions: { paths: { '@core': [resolve('index.ts')], '@core/*': [resolve('*')] } },
    },
    sourcemap: true,
    treeshake: true,
    esbuildOptions: (options) => {
        options.alias = { '@core': '.' }
    },
    onSuccess: async () => {
        cpSync('assets', 'dist/assets', { recursive: true })
        const theme = THEME_FILES.map((file) => readFileSync(`theme/${file}`, 'utf8')).join('\n')
        writeFileSync('dist/theme.css', `@layer nodes {\n${theme}\n}`)
    },
})
