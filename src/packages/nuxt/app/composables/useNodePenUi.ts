import { useAppConfig } from '#imports'

/** Extra classes per part, such as `{ node: { body: 'my-node' } }`. */
export type NodePenUi = Record<string, Record<string, string | undefined> | undefined>

declare module 'nuxt/schema' {
    interface AppConfigInput {
        nodepen?: NodePenUi
    }
}

// @lat: [[nuxt-layer#Styling by apps]]
/**
 * Gives each part its fixed class, plus any that the app adds in `app.config.ts`:
 * `ui('body')` in the `node` component is `np-node-body` and `nodepen.node.body`.
 */
export function useNodePenUi(component: string) {
    const config = useAppConfig() as { nodepen?: NodePenUi }

    return (part?: string): (string | undefined)[] => [
        part ? `np-${component}-${part}` : `np-${component}`,
        config.nodepen?.[component]?.[part ?? 'root'],
    ]
}
