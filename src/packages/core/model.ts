// @lat: [[model-view#Separate entry point]]
/**
 * The 3D view, without a framework. It is separate from `core.ts` because it brings in three.js, which
 * an app only has to load when it shows a model.
 *
 * Nothing reachable from here may import React. `npm run check:core` checks this.
 */
export { createModelViewer } from './model-view/selva/createModelViewer'
export { resetThumbnailShot } from './model-view/selva/thumbnailShutter'
