# Model view

The 3D view shows the solution's model and attached Rhino files, and lets people pick geometry for a parameter. It is written without a framework, and both versions mount the same viewer.

[[src/packages/core/model-view/selva/createModelViewer.ts#createModelViewer]] draws into an element and listens to the [[store]] by itself. Selva's visualization package does the rendering, on top of three.js.

## Separate entry point

[[src/packages/core/model.ts]] is not part of the [[architecture#Shared core]], because it brings in three.js. The Nuxt layer loads it after the canvas, and an app that turns the view off never loads it.

If the viewer cannot start, for example without WebGL, the canvas still works.

## Picking geometry

Picking starts from a parameter's menu. The chosen objects are stored on that parameter as references to the Rhino file and the object in it, which expires the solution.

[[src/packages/core/store/dispatch.ts#createDispatch]] has the actions that start and finish it. In the Nuxt layer, a closed view opens to the full width until you finish.
