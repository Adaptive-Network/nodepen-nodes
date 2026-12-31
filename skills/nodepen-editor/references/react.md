# The React version

`<NodesApp>` needs React 19. It takes the same documents, templates and solutions as the Nuxt layer, but its events are `on…` props, and most of them get the editor's whole state.

Set up the registry as the main skill explains, then:

```sh
npm install @adaptive-network/nodepen-react
```

It also exports the types. For other helpers, add `@adaptive-network/nodepen-core` in the same version.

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

- `solution` and `attachments` are required. Pass `null` and an empty object if you have none.
- Keep `document`, `templates`, `solution` and `attachments` stable between renders. A new object loads again.
- The app holds the history: answer `onUndo` and `onRedo` by changing `document`.
- `flags` turns parts on and off, such as `{ isEditable: false }` or `{ hideInterface: true }`. `features` does the same for buttons, such as `{ enableShareButton: false }`. The lists are in `src/packages/core/types/App.ts` in the checkout.
- All callbacks are in `NodesAppCallbacks` in `src/packages/core/store/state.ts`.
- Themes work through the same CSS variables as in the Nuxt layer. The classes in `app.config.ts` and replacing components are for Nuxt only.
