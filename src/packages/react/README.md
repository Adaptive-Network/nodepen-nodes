# NodePen for React

The NodePen editor for React 19. It is built on [`nodepen-core`](../core), which npm installs with it.

```sh
npm install @adaptive-network/nodepen-react
```

```tsx
import { NodesApp } from '@adaptive-network/nodepen-react'
import type { Document, NodeTemplate } from '@adaptive-network/nodepen-react'
import '@adaptive-network/nodepen-react/styles.css'
```

`NodesApp` fills its parent, so give that a size. See [Install](../../../README.md#install) for the registry, and [the preview](../../../dev/main.tsx) for an example with every prop.
