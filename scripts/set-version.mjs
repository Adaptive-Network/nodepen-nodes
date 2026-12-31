// Gives core, React and Nuxt the same version, and makes React and Nuxt ask for exactly that core.
// Two versions of the core in one app would mean two stores.
// The publish workflow runs this with the version from the release's tag.
import { readFileSync, writeFileSync } from 'node:fs'

const CORE = '@adaptive-network/nodepen-core'
const version = process.argv[2]

if (!/^\d+\.\d+\.\d+(-[\w.-]+)?$/.test(version ?? '')) {
    console.error(`"${version ?? ''}" is not a version. Use one such as 1.2.3 or 1.2.3-beta.1, which as a release tag can start with a "v".`)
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

console.log(`All three packages are now ${version}.`)
