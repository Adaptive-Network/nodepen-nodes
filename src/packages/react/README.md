# NodePen for React

The NodePen editor for React 19. It is built on [`nodepen-core`](../core), which npm installs with it.

How data flows in and out of the editor, and how to run scripts, is in the [main README](../../../README.md#how-the-editor-works).

```sh
npm install @adaptive-network/nodepen-react
```

See [Install](../../../README.md#install) for the registry.

## Use it in an app

```tsx
import { useCallback, useState } from 'react'
import { NodesApp } from '@adaptive-network/nodepen-react'
import type { Document, DocumentAttachments, NodesAppState, NodeTemplate } from '@adaptive-network/nodepen-react'
import '@adaptive-network/nodepen-react/styles.css'

// Outside the component, so that its identity never changes.
const attachments: DocumentAttachments = {}

export function Editor({ initial, templates }: { initial: Document; templates: NodeTemplate[] }) {
    const [document, setDocument] = useState(initial)
    const save = useCallback((state: NodesAppState) => setDocument(state.document), [])

    return (
        <div style={{ width: '100%', height: '100vh' }}>
            <NodesApp
                document={document}
                templates={templates}
                solution={null}
                attachments={attachments}
                onSaveDocument={save}
            />
        </div>
    )
}
```

- The editor fills its parent, so give that a size.
- Keep `document`, `templates`, `solution` and `attachments` stable between renders. A new object loads again.
- Your app holds the history: answer `onUndo` and `onRedo` by changing `document`.
- `flags` turns parts on and off, such as `{ isEditable: false }`, and `features` does the same for buttons. Both are in [`App.ts`](../core/types/App.ts), and all callbacks are in [`state.ts`](../core/store/state.ts).

## Theme it

Set the CSS variables from [`tokens.css`](../core/theme/tokens.css) in your own CSS, such as `:root { --np-ink: #312e81; }`. They work the same as in the [Nuxt layer](../nuxt/README.md#theme-it). For the dark preset, add the class `np-theme-dark` to `<html>`.

## Work on this package

Run `npm run build` and then `npm run preview` in the repo root. The preview is in [`dev`](../../../dev/main.tsx).

## Credit

NodePen was created by [Chuck Driesler](https://github.com/cdriesler). This package is part of [an overhaul](https://github.com/Adaptive-Network/nodepen-nodes#where-this-comes-from) of the structure of the original, [nodepen/nodes](https://github.com/nodepen/nodes), and isn't intended to be merged into it any time soon. MIT licensed.
