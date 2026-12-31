import { execSync } from 'node:child_process'
import { resolve } from 'node:path'
import { defineConfig } from 'tsup'

export default defineConfig({
    entry: ['index.ts'],
    format: ['esm'],
    outExtension: () => ({ js: '.mjs', dts: '.d.mts' }),
    clean: true,
    // tsup can't find `@/store` with the relative paths in tsconfig.json.
    dts: { compilerOptions: { paths: { '@/*': [resolve('*')], $: [resolve('store')] } } },
    sourcemap: true,
    treeshake: true,
    esbuildOptions: (options) => {
        options.alias = { '@': '.', $: './store' }
    },
    onSuccess: async () => {
        execSync('tailwindcss build -i tailwind.css -o dist/styles.css && node postbuild.mjs', { stdio: 'inherit' })
    },
})
