import * as THREE from 'three'
import { initThree, type ThreeViewer } from '@selvajs/visualization/render'
import { internalCallbacksRef } from '@core/store/internalCallbacksRef'
import { store } from '@core/store/vanilla'
import type { NodesAppState } from '@core/store/state'
import { resolveThemeColor } from '@core/theme/theme'
import { getNextSelection, getSelectionMode } from '@core/utils/selection'
import { buildSelvaObjects, isRhinoModelUrl, loadSelvaModel } from './loadSelvaModel'
import { applySolutionStyle, disposeSolutionObjects, getSolutionAddress, indexSolutionObjects } from './solutionObjects'
import type { SolutionViewState } from './solutionStyle'
import {
    applyContextStyle,
    createReferenceModelLoader,
    disposeReferenceModel,
    getModelKey,
    isSelectable,
    loadReferenceModel
} from './referenceModels'
import { CONTEXT_COLOR_MATERIALS } from './selvaMaterials'
import { pickNearest } from './selvaPicking'
import { createThumbnailShutter, type ThumbnailSubject } from './thumbnailShutter'
import { waitForIdle } from './idleWatcher'

/** Below Selva's own measure tool (0) and view gizmo (-100), so either claims its clicks first. */
const PICK_TOOL_PRIORITY = -200

/** Whether an object is something drawn: a mesh (Selva's fat curves included), a line or points. */
const isDrawable = (object: THREE.Object3D): boolean => {
    return object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points
}

const getBounds = (roots: THREE.Object3D[], nodeInstanceId?: string, portInstanceId?: string): THREE.Box3 => {
    const bounds = new THREE.Box3()
    const objectBounds = new THREE.Box3()
    const isNarrowed = !!nodeInstanceId || !!portInstanceId

    for (const root of roots) {
        root.updateMatrixWorld(true)

        root.traverseVisible((object) => {
            if (!isDrawable(object)) {
                return
            }

            if (isNarrowed) {
                const address = getSolutionAddress(object)

                if (!address) {
                    return
                }

                if (nodeInstanceId && address.nodeInstanceId !== nodeInstanceId) {
                    return
                }

                if (portInstanceId && address.portInstanceId !== portInstanceId) {
                    return
                }
            }

            objectBounds.setFromObject(object)

            if (!objectBounds.isEmpty()) {
                bounds.union(objectBounds)
            }
        })
    }

    return bounds
}

/** Stretches the camera's far plane to reach everything in `bounds`. Selva refits the near plane itself. */
const fitFarPlane = (viewer: ThreeViewer, bounds: THREE.Box3): void => {
    if (bounds.isEmpty()) {
        return
    }

    const size = bounds.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)

    viewer.camera.far = Math.max(2000, maxDim * 20)
    viewer.camera.updateProjectionMatrix()
}

const getSolutionViewState = (state: NodesAppState): SolutionViewState => {
    return {
        isExpired: state.solution.flags.isModelExpired,
        selectedNodeIds: new Set(state.registry.selection.nodes),
        hiddenNodeIds: new Set(
            Object.entries(state.document.nodes)
                .filter(([, node]) => {
                    return node.status.isVisible === false
                })
                .map(([id]) => {
                    return id
                })
        ),
        hover: state.registry.hover
    }
}

/** The ids of hidden nodes, as one string, so a selector only re-renders when the set changes. */
const selectHiddenNodesKey = (state: NodesAppState): string => {
    return Object.entries(state.document.nodes)
        .filter(([, node]) => {
            return node.status.isVisible === false
        })
        .map(([id]) => {
            return id
        })
        .sort()
        .join(',')
}

type LoadedReferenceModel = {
    url: string
    root: THREE.Object3D | null
    isSettled: boolean
}

/**
 * Draws the solution and the attached models in `container`, and keeps them up to date with the store.
 * It knows nothing about React or Vue: each of them only has to call this, and `dispose` at the end.
 */
export const createModelViewer = (container: HTMLElement): { dispose: () => void } => {
    const { apply, clearSelection, selectNodes } = store.getState().dispatch
    const { isThumbnail, isHomePage } = store.getState().app.flags

    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'display: block; width: 100%; height: 100%'
    container.appendChild(canvas)

    const viewer = initThree(canvas, {
        look: 'technical',
        environment: {
            backgroundColor: resolveThemeColor('canvas', container),
            // Do not set to true: attempts to fetch an unavailable hdr
            enableEnvironmentLighting: false
        },
        lighting: {
            enableHemisphereLight: true,
            hemisphereIntensity: 1.2,
            ambientLightIntensity: 0.8
        },
        grid: {
            enabled: !isThumbnail && !isHomePage,
            cellSize: 1,
            majorEvery: 10,
            fadeDistance: 250,
            cellColor: 0xd6dbdb,
            majorColor: resolveThemeColor('ink-muted', container)
        },
        render: {
            ambientOcclusion: false,
            enableShadows: false,
            onDemand: !isHomePage,
            preserveDrawingBuffer: isThumbnail
        },
        events: {
            enableEventHandlers: false
        }
    })

    // Selva always fills the scene background (it falls back to its own grey when unset). Clear it so the
    // transparent canvas shows what is behind it. Thumbnails keep the fill since they're captured as-is.
    if (!isThumbnail) {
        viewer.scene.background = null
    }

    const content = new THREE.Group()
    content.name = 'nodepen-solution'
    viewer.scene.add(content)

    const context = new THREE.Group()
    context.name = 'nodepen-context'
    viewer.scene.add(context)

    const loader = createReferenceModelLoader()
    const loaded = new Map<string, LoadedReferenceModel>()

    let isDisposed = false
    let hasFramed = false
    /** Whether the solution has arrived since this viewer was made, or there is none to wait for. */
    let isSolutionSettled = false
    /** Goes up with every solution, so that a slow download can tell that it is out of date. */
    let latestSolution = 0

    const takeThumbnail = createThumbnailShutter(viewer, () => !isDisposed)

    const offerThumbnail = (subject: ThumbnailSubject, bounds: THREE.Box3): void => {
        if (isThumbnail && !isDisposed) {
            takeThumbnail(subject, bounds)
        }
    }

    /** Restyles everything drawn for the store's current state, and repaints. */
    const restyle = (): void => {
        const state = store.getState()

        applySolutionStyle(content, getSolutionViewState(state))
        applyContextStyle(context, state.ui.model)

        viewer.invalidate()
    }

    const frameInitial = (): void => {
        if (isDisposed || hasFramed) {
            return
        }

        const bounds = getBounds([content, context])

        if (bounds.isEmpty()) {
            return
        }

        fitFarPlane(viewer, bounds)
        viewer.cameraController.frameBounds(bounds, false)

        const isContextSettled = [...loaded.values()].every((entry) => {
            return entry.isSettled
        })

        hasFramed = isSolutionSettled && isContextSettled
    }

    const zoomToExtents = (nodeInstanceId?: string, portInstanceId?: string) => {
        const isNarrowed = !!nodeInstanceId || !!portInstanceId
        const bounds = getBounds(isNarrowed ? [content] : [content, context], nodeInstanceId, portInstanceId)

        if (bounds.isEmpty()) {
            return
        }

        viewer.cameraController.frameBounds(bounds, true)
    }

    const unregisterPickTool = isThumbnail || isHomePage
        ? () => { }
        : viewer.tools.register({
            id: 'nodepen',
            priority: PICK_TOOL_PRIORITY,
            tool: {
                handleClick: (event: MouseEvent): boolean => {
                    const { ui } = store.getState()
                    const mode = getSelectionMode(event)

                    if (ui.model.mode === 'select') {
                        const pickState = ui.model

                        const hit = pickNearest(viewer, event, [context], (object) => {
                            return isDrawable(object)
                                && typeof object.userData?.attributes?.id === 'string'
                                && !!getModelKey(object)
                                && isSelectable(object, pickState)
                        })

                        if (!hit) {
                            return true
                        }

                        const modelKey = getModelKey(hit.object)!
                        const guid: string = hit.object.userData.attributes.id

                        apply((state) => {
                            const current = state.ui.model.selection[modelKey] ?? []

                            state.ui.model.selection = {
                                ...state.ui.model.selection,
                                [modelKey]: getNextSelection(current, [guid], mode)
                            }
                        })

                        return true
                    }

                    const hit = pickNearest(viewer, event, [content], (object) => {
                        return !!getSolutionAddress(object)?.nodeInstanceId
                    })

                    const nodeInstanceId = hit ? getSolutionAddress(hit.object)?.nodeInstanceId : undefined

                    if (nodeInstanceId) {
                        selectNodes([nodeInstanceId], mode)
                    } else if (mode === 'set') {
                        clearSelection()
                    }

                    return true
                }
            }
        })

    internalCallbacksRef.zoomToExtents = zoomToExtents

    /** Three.js cannot read css variables, so this passes on the theme's ink when the theme changes. */
    const updateColors = (): void => {
        const ink = resolveThemeColor('ink', container)

        for (const material of CONTEXT_COLOR_MATERIALS) {
            material.color.set(ink)
        }

        viewer.invalidate()
    }

    updateColors()

    const themeObserver = new MutationObserver(updateColors)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })

    const updateGrid = (showGrid: boolean): void => {
        viewer.grid?.setVisible(showGrid)
        viewer.invalidate()
    }

    /** The document's attached reference models. */
    const updateReferenceModels = (referenceModels: Record<string, string> | undefined): void => {
        const wanted = referenceModels ?? {}

        for (const [modelKey, entry] of [...loaded]) {
            if (wanted[modelKey] === entry.url) {
                continue
            }

            if (entry.root) {
                disposeReferenceModel(entry.root)
            }

            loaded.delete(modelKey)
            viewer.invalidate()
        }

        for (const [modelKey, url] of Object.entries(wanted)) {
            if (loaded.has(modelKey)) {
                continue
            }

            const entry: LoadedReferenceModel = { url, root: null, isSettled: false }
            loaded.set(modelKey, entry)

            loadReferenceModel(loader, modelKey, url)
                .then(async (root) => {
                    await waitForIdle()

                    // Replaced or unmounted while it loaded.
                    if (loaded.get(modelKey) !== entry || isDisposed) {
                        disposeReferenceModel(root)
                        return
                    }

                    entry.root = root
                    entry.isSettled = true
                    context.add(root)

                    restyle()
                    frameInitial()
                    offerThumbnail('context', getBounds([root]))
                })
                .catch((e) => {
                    console.error(`[ SelvaCanvas ] Could not load reference model ${modelKey}`, e)

                    if (loaded.get(modelKey) === entry) {
                        entry.isSettled = true
                        frameInitial()
                        offerThumbnail('context', new THREE.Box3())
                    }
                })
        }
    }

    /** The solution's display model. */
    const updateSolution = (solutionModelUrl: string | null): void => {
        latestSolution += 1

        const id = latestSolution
        const isCurrent = (): boolean => !isDisposed && id === latestSolution

        // Solutions saved before Selva point at a .3dm, which isn't drawn. The next solve replaces it.
        if (!solutionModelUrl || isRhinoModelUrl(solutionModelUrl)) {
            if (store.getState().solution.flags.isFailed) {
                disposeSolutionObjects(content)
                content.clear()
                viewer.invalidate()
            }

            isSolutionSettled = true
            frameInitial()
            offerThumbnail('solution', new THREE.Box3())

            return
        }

        const load = async () => {
            try {
                const batch = await loadSelvaModel(solutionModelUrl)

                await waitForIdle()

                if (!isCurrent()) {
                    return
                }

                const objects = await buildSelvaObjects(batch, viewer.getMaterialAppearance())

                await waitForIdle()

                if (!isCurrent()) {
                    return
                }

                disposeSolutionObjects(content)
                content.clear()
                content.add(...objects)

                indexSolutionObjects(content)

                apply((state) => {
                    state.solution.flags.isModelExpired = false
                    state.solution.messages.model = {
                        status: 'ok',
                        message: `Loaded ${objects.length} objects.`
                    }
                })

                restyle()
                isSolutionSettled = true
                frameInitial()
                fitFarPlane(viewer, getBounds([content, context]))

                const state = store.getState()

                if (state.app.flags.isHomePage) {
                    setTimeout(() => {
                        internalCallbacksRef.zoomToExtents?.()
                        state.callbacks.onHomePageReady?.(store.getState())
                    }, 1000)
                }

                offerThumbnail('solution', getBounds([content]))
            } catch (e) {
                if (!isCurrent()) {
                    return
                }

                console.error('[ SelvaCanvas ] Could not load display model', e)

                isSolutionSettled = true
                frameInitial()

                apply((state) => {
                    state.solution.messages.model = {
                        status: 'error',
                        message: e instanceof Error ? e.message : 'Could not load display model.'
                    }
                })

                offerThumbnail('solution', new THREE.Box3())
            }
        }

        load()
    }

    /** Runs `update` now, and again each time that part of the store changes. */
    const follow = <T,>(selector: (state: NodesAppState) => T, update: (value: T) => void): (() => void) => {
        let value = selector(store.getState())
        update(value)

        return store.subscribe((state) => {
            const next = selector(state)

            if (!Object.is(value, next)) {
                value = next
                update(next)
            }
        })
    }

    const unsubscribers = [
        follow((state) => state.geometry.showGrid, updateGrid),
        follow((state) => state.registry.selection.nodes, restyle),
        follow((state) => state.registry.hover, restyle),
        follow((state) => state.solution.flags.isModelExpired, restyle),
        follow(selectHiddenNodesKey, restyle),
        follow((state) => state.ui.model, restyle),
        follow((state) => state.attachments.reference_model, updateReferenceModels),
        follow((state) => state.solution.data?.solutionModelUrl ?? null, updateSolution),
    ]

    return {
        dispose: () => {
            isDisposed = true

            for (const unsubscribe of unsubscribers) {
                unsubscribe()
            }

            themeObserver.disconnect()
            unregisterPickTool()

            if (internalCallbacksRef.zoomToExtents === zoomToExtents) {
                internalCallbacksRef.zoomToExtents = undefined
            }

            for (const { root } of loaded.values()) {
                if (root) {
                    disposeReferenceModel(root)
                }
            }

            loaded.clear()
            loader.dispose()

            disposeSolutionObjects(content)
            viewer.dispose()
            canvas.remove()
        }
    }
}
