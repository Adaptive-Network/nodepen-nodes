// Lists every file in src/packages/core that depends on React or on the React package.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const core = fileURLToPath(new URL('../src/packages/core', import.meta.url))

// 'zustand' is React-bound, but 'zustand/vanilla' and 'zustand/middleware/*' are not.
// '@/' and '$' are the React package's own aliases.
const REACT_IMPORT = /(?:from|import)\s*\(?\s*['"]((?:react|react-dom|zustand)(?:\/client|\/jsx-runtime)?|\$|@\/[^'"]*|(?:\.\.\/)+react(?:\/[^'"]*)?)['"]/

const files = readdirSync(core, { recursive: true }).filter((file) => !/^(dist|node_modules)\b/.test(file) && /\.tsx?$/.test(file) && !/\.spec\.tsx?$/.test(file))

const offenders = files
    .map((file) => [file, readFileSync(join(core, file), 'utf8').match(REACT_IMPORT)?.[1]])
    .filter(([, dependency]) => dependency)

if (offenders.length > 0) {
    console.error('The core still depends on React:\n')
    for (const [file, dependency] of offenders) {
        console.error(`  ${file} imports '${dependency}'`)
    }
    process.exit(1)
}

console.log('The core does not depend on React.')
