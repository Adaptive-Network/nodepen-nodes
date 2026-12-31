// Gives core, React and Nuxt the same version, and makes React and Nuxt ask for exactly that core.
// Two versions of the core in one app would mean two stores.
import { readFileSync, writeFileSync } from 'node:fs'

const CORE = '@adaptive-network/nodepen-core'
const version = process.argv[2]

if (!/^\d+\.\d+\.\d+(-[\w.-]+)?$/.test(version ?? '')) {
    console.error('Usage: npm run set-version 1.2.3')
    process.exit(1)
}

for (const name of ['core', 'react', 'nuxt']) {
    const file = new URL(`../src/packages/${name}/package.json`, import.meta.url)
    const manifest = JSON.parse(readFileSync(file, 'utf8'))
    manifest.version = version
    if (manifest.dependencies[CORE]) {
        manifest.dependencies[CORE] = version
    }
    writeFileSync(file, `${JSON.stringify(manifest, null, 4)}\n`)
}

console.log(`All three packages are now ${version}. Run "npm install" to update the lockfile.`)
