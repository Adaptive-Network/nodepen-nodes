---
name: nodepen-editor
description: Adds the NodePen node editor (a web client for Grasshopper scripts) to a Nuxt app and connects it to the app's data. Use for any work with <NodePenEditor>, the @adaptive-network/nodepen packages or the NodePen Nuxt layer, such as installing it, saving documents, undo and redo, sending documents to a compute server and showing solutions, live cursors, side panels, editor events, or fixing an editor that is blank or doesn't update. Also covers the React version, NodesApp.
---

# Put the NodePen editor in an app

NodePen has a Vue version, a Nuxt layer with `<NodePenEditor>`, and a React version, `<NodesApp>`. This guide is for Nuxt. For React, read [references/react.md](references/react.md).

The editor draws and edits a **document**. It never calls a server. The app passes data in as props and hears about everything else as events, so saving, undo, solving and live updates are the app's work.

Two related skills: `nodepen-documents` for creating or changing documents in code, and `nodepen-theming` for the look and for replacing components.

## Install

The packages are private, in the GitHub Packages registry of the Adaptive-Network organization. The app needs this once:

```ini
# .npmrc, next to the app's package.json
@adaptive-network:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

`NODE_AUTH_TOKEN` is a classic personal access token with the `read:packages` scope. Ask the user to set it, and never write the token itself into a file.

```sh
npm install @adaptive-network/nodepen-nuxt @adaptive-network/nodepen-core
```

Keep both on the same version: two cores in one app would mean two stores. If npm answers 404 or 403, the token is missing, can't read the packages, or that version isn't published. Then (the type check needs `@types/node` as a dev dependency):

```ts
// nuxt.config.ts
export default defineNuxtConfig({
    extends: ['@adaptive-network/nodepen-nuxt'],
})
```

The layer brings its own CSS, components and composables, so there is nothing else to register. Import types and helpers from `@adaptive-network/nodepen-core`, also in `server/`. Never import `@adaptive-network/nodepen-react` in a Nuxt app: that is the React version.

These skills sometimes point to files in "the checkout". That is a clone of https://github.com/Adaptive-Network/nodepen-nodes, which you only need for reading its source.

## The smallest editor

```vue
<!-- app/components/ScriptEditor.vue -->
<script setup lang="ts">
import type { Document, NodeTemplate } from '@adaptive-network/nodepen-core'

const props = defineProps<{ initial: Document; templates: NodeTemplate[] }>()

const document = shallowRef(props.initial)
</script>

<template>
    <NodePenEditor v-model:document="document" :templates />
</template>
```

```vue
<!-- app/pages/index.vue -->
<script setup lang="ts">
import type { Document, NodeTemplate } from '@adaptive-network/nodepen-core'

const { data: document } = await useFetch<Document>('/api/document', { deep: false })
const { data: templates } = await useFetch<NodeTemplate[]>('/api/templates', { deep: false, default: () => [] })
</script>

<template>
    <main style="height: 100dvh">
        <ScriptEditor v-if="document" :initial="document" :templates />
    </main>
</template>
```

What makes this work, and what goes wrong without it:

- **Height.** The editor fills its parent, so a parent without a height gives a blank page.
- **`shallowRef`, and `deep: false` on `useFetch`.** Every edit gives a whole new document. Deep reactivity would wrap thousands of objects for nothing.
- **A new object for every change.** The editor compares `document`, `templates`, `solution` and `attachments` by identity. If you change one in place, nothing happens. Assign a changed copy.
- **`import type { Document }`.** Without it, TypeScript silently uses the browser's own `Document` type.
- **The type argument on `useFetch`.** Nuxt's inferred type for a serialized document doesn't match `Document`.
- **One editor per page.** All editors share one store. To switch documents, change `document`, or give the editor a `:key` to also reset its selection and camera.

`<NodePenEditor>` only renders in the browser, so it needs no `<ClientOnly>` around it.

**Templates** describe the components that exist, such as "Series", with their inputs and outputs. They come from your compute server. A node whose template is missing is not drawn. For a prototype, use `dev/templates.json` in the checkout, which has a small set. Its type needs a cast: `data as unknown as NodeTemplate[]`.

## Undo and redo

The editor has no history. It emits `undo` and `redo` for Ctrl+Z and Ctrl+Y, and the app answers by changing `document`. Every document is a new object, so a history only has to keep the old ones:

```ts
// app/composables/useDocumentHistory.ts
import type { Document } from '@adaptive-network/nodepen-core'

export function useDocumentHistory(initial: Document) {
    const document = shallowRef(initial)
    let past: Document[] = []
    let future: Document[] = []

    const step = (from: Document[], to: Document[]) => {
        const next = from.pop()
        if (!next) return
        to.push(document.value)
        document.value = next
    }

    return {
        document,
        save(next: Document) {
            past.push(document.value)
            future = []
            document.value = next
        },
        undo: () => step(past, future),
        redo: () => step(future, past),
    }
}
```

```vue
<NodePenEditor :document :templates @update:document="save" @undo="undo" @redo="redo" />
```

## Save

`update:document` fires after each finished edit, not during a drag. Several changes in one action arrive as one event. Watch `document` and debounce the request to your server. Send the whole document as JSON.

Moving a node also fires it, so a save doesn't always mean that the results changed.

## Solve and show results

Send the document to the compute server and pass the answer in as `solution`. Set `solution` to `null` while you wait: the editor keeps showing the old results and marks them as out of date. Cancel the old request when the document changes again, or a slow answer can replace a newer one.

```ts
// app/composables/useSolution.ts
import type { Document, DocumentSolutionData } from '@adaptive-network/nodepen-core'

export function useSolution(document: Readonly<Ref<Document>>) {
    const solution = shallowRef<DocumentSolutionData | null>(null)

    watch(document, (next, _, onCleanup) => {
        const abort = new AbortController()
        const timer = setTimeout(async () => {
            solution.value = null
            try {
                solution.value = await $fetch<DocumentSolutionData>('/api/solve', {
                    method: 'POST',
                    body: next,
                    signal: abort.signal,
                })
            } catch (error) {
                if (!abort.signal.aborted) console.error('Could not solve the document', error)
            }
        }, 300)

        onCleanup(() => {
            clearTimeout(timer)
            abort.abort()
        })
    }, { immediate: true })

    return solution
}
```

Give every solution a new `solutionId`: with the same id, the editor doesn't treat it as a new result. The `nodepen-documents` skill has the shape of a solution.

## Everything else

Read [references/props-and-events.md](references/props-and-events.md) before you add any of these: read-only mode, side panels, your own panels, the 3D view and Rhino files, choosing files, scripts and clusters, added ports, or other people's cursors.

## Check your work

Run `npx nuxt typecheck`, then open the page and check these, because a type check finds none of them:

1. The nodes and the wires between them are visible.
2. Dragging a node keeps it where you let go. If it jumps back, `update:document` isn't stored.
3. Ctrl+Z moves it back.
4. The console has no errors.
