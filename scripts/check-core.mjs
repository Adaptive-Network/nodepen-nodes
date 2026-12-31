// Lists every file reachable from src/core.ts or src/model.ts that still depends on React.
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// 'zustand' is React-bound, but 'zustand/vanilla' and 'zustand/middleware/*' are not.
const REACT_IMPORT = /from\s+['"](react|react-dom|zustand)(\/client|\/jsx-runtime)?['"]/

const { metafile } = await build({
    absWorkingDir: root,
    entryPoints: ['src/core.ts', 'src/model.ts'],
    outdir: 'dist',
    bundle: true,
    format: 'esm',
    packages: 'external',
    alias: { '@': './src', $: './src/store' },
    metafile: true,
    write: false,
    logLevel: 'error',
})

const offenders = Object.keys(metafile.inputs)
    .map((file) => [file, readFileSync(`${root}/${file}`, 'utf8').match(REACT_IMPORT)?.[1]])
    .filter(([, dependency]) => dependency)

if (offenders.length > 0) {
    console.error('The core still depends on React:\n')
    for (const [file, dependency] of offenders) {
        console.error(`  ${file} imports '${dependency}'`)
    }
    process.exit(1)
}

console.log('The core does not depend on React.')
