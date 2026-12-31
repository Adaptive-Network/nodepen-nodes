// Stops a release whose tag doesn't match the packages, before anything is published.
// Prints the npm tag to publish under: `latest`, or `next` for a pre-release.
import { readFileSync } from 'node:fs'

const CORE = '@adaptive-network/nodepen-core'
const [tag = '', prerelease] = process.argv.slice(2)
const version = tag.replace(/^v/, '')
const problems = []

for (const name of ['core', 'react', 'nuxt']) {
    const file = new URL(`../src/packages/${name}/package.json`, import.meta.url)
    const manifest = JSON.parse(readFileSync(file, 'utf8'))
    const core = manifest.dependencies[CORE]

    if (manifest.version !== version) {
        problems.push(`${manifest.name} is version ${manifest.version}, but the release tag is "${tag}".`)
    }
    if (core && core !== manifest.version) {
        problems.push(`${manifest.name} ${manifest.version} asks for version ${core} of the core.`)
    }
}

const isPrerelease = prerelease === 'true'

if (version.includes('-') !== isPrerelease) {
    problems.push(
        isPrerelease
            ? `The release is marked as a pre-release, so its version needs an ending such as ${version}-beta.1.`
            : `${version} is a pre-release version, so mark the release as a pre-release.`
    )
}

if (problems.length > 0) {
    console.error(`Nothing was published.\n\n${problems.join('\n')}\n`)
    console.error('To change the version, run "npm run set-version 1.2.3" and "npm install", and merge that before you create the release.')
    process.exit(1)
}

console.log(isPrerelease ? 'next' : 'latest')
