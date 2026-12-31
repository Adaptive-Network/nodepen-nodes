import React, { useCallback, useEffect, useLayoutEffect } from 'react'
import type * as NodePen from '@core/types'
import { useDispatch, useStore } from '$'
import type { NodesAppCallbacks } from '$'
import { DEFAULT_DOCUMENT_PREFERENCES, LANGUAGE_DOCUMENT_PREFERENCES } from '@core/constants'
import { ControlsContainer } from '@/components'
import { PseudoShadowsContainer } from './views/common'
import { StaticDialogLayer } from './views/static/dialog-layer'
import { DocumentView, ModelView } from './views'
import { InterfacePanelCallbacksProvider } from './components/layout/panel/InterfacePanelContext'
import { resetThumbnailShot } from '@core/model-view/selva/thumbnailShutter'
import { initialState } from '@core/store/state'
import { syncPresence } from '@core/store/utils/syncPresence'

type NodesAppProps = {
    document: NodePen.Document
    solution: NodePen.DocumentSolutionData | null
    templates: NodePen.NodeTemplate[]
    attachments: NodePen.DocumentAttachments
    preferences?: NodePen.DocumentPreferences
    presence?: NodePen.DocumentPresence
    flags?: NodePen.AppFlags
    features?: NodePen.AppFeatures
} & NodesAppCallbacks & {
    children?: React.ReactNode
}

export const NodesApp = ({
    document,
    templates,
    solution,
    attachments,
    presence,
    preferences,
    flags,
    features,
    children,
    ...callbacks
}: NodesAppProps): React.ReactElement => {
    const { apply, loadDocument, loadTemplates, loadSolutionData, loadPreferences } = useDispatch()

    useEffect(() => {
        // Reset state on unmount
        return () => {
            useStore.setState(initialState)
        }
    }, [])

    useEffect(() => {
        loadDocument(document)
    }, [document])

    useEffect(() => {
        resetThumbnailShot()

        apply((state) => {
            state.attachments = attachments
        })
    }, [attachments])

    useEffect(() => {
        loadTemplates(templates ?? [])
    }, [templates])

    const language = document.meta?.language ?? 'gh'

    useEffect(() => {
        loadPreferences({ ...DEFAULT_DOCUMENT_PREFERENCES, ...LANGUAGE_DOCUMENT_PREFERENCES[language], ...preferences })
    }, [preferences, language])

    useEffect(() => {
        apply((state) => {
            state.callbacks = callbacks
        })
    }, [callbacks])

    useLayoutEffect(() => {
        apply((state) => {
            state.app.features = {
                ...state.app.features,
                ...features
            }
            state.app.flags = {
                ...state.app.flags,
                ...flags
            }
        })
    }, [features, flags])

    useEffect(() => {
        resetThumbnailShot()

        loadSolutionData(solution)
    }, [solution])

    useEffect(() => {
        apply((state) => {
            syncPresence(state, presence)
        })
    }, [
        presence?.sessionId,
        presence?.sessions,
        presence?.cursors,
        presence?.cameras,
        presence?.selection,
        presence?.selectionRegions,
        presence?.wires,
        presence?.drag,
    ])

    return <NodesAppInternal>{children}</NodesAppInternal>
}

const NodesAppInternal = React.memo(({ children }: React.PropsWithChildren<{}>) => {
    const canvasRootRef = useStore((state) => state.registry.canvasRoot)

    const { apply } = useDispatch()

    const handleDragEnter = useCallback((_e: React.DragEvent<HTMLDivElement>) => {
        apply((state) => {
            if (state.layout.fileUpload.isActive) {
                return
            }

            state.layout.fileUpload = {
                isActive: true,
                activeFile: null,
                uploadStatus: 'none',
            }
        })
    }, [])

    return (<InterfacePanelCallbacksProvider>
        <div
            id="np-app-root"
            className="np-w-full np-h-full np-relative np-overflow-hidden no-drag"
            ref={canvasRootRef}
            onDragStart={(e) => e.preventDefault()}
        >
            {/* <FileUploadOverlayContainer /> */}
            <ControlsContainer />
            <PseudoShadowsContainer />
            <StaticDialogLayer />
            <DocumentView />
            <ModelView />
            {children}
        </div>
    </InterfacePanelCallbacksProvider>
    )
})
