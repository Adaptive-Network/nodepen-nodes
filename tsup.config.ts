import { defineConfig } from "tsup"
import { execSync } from 'child_process'
import fs from "node:fs"

export default defineConfig({
    entry: {
        "index": "src/packages/react/index.ts",
        "core": "src/packages/core/index.ts",
        "model": "src/packages/core/model.ts",
        "constants": "src/packages/core/constants.ts",
        "utils/index": "src/packages/core/utils/index.ts",
    },
    format: ["esm"],
    dts: true,
    sourcemap: true,
    treeshake: true,
    external: [
        "react",
        "react-dom",
    ],
    esbuildPlugins: [],
    esbuildOptions: (options) => {
        options.alias = {
            "@core": "./src/packages/core",
            "@": "./src/packages/react",
            "$": "./src/packages/react/store",
        };
    },
    onSuccess: async () => {
        fs.mkdirSync("dist", { recursive: true })
        fs.cpSync("src/packages/core/assets", "dist/assets", { recursive: true })
        execSync('npm run postbuild', { stdio: 'inherit' })
    },
    watch: process.env.WATCH === "1",
})