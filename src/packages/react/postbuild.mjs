import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const styles = 'dist/styles.css'

// UI SDK's own layer goes first, so that every other style wins over it.
const uiSdkCss = readFileSync(createRequire(import.meta.url).resolve('@ui-sdk/core/layer.css'), 'utf8')
writeFileSync(styles, `${uiSdkCss}\n@layer nodes {\n${readFileSync(styles, 'utf8')}\n}`)

// The font files that the stylesheet points to.
cpSync('../core/assets', 'dist/assets', { recursive: true })
