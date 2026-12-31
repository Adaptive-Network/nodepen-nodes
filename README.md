<img src="np-banner.png" >

NodePen is a web client for Grasshopper. This repo contains its node editor, as a React package and a Nuxt layer that share one core.

## Where this comes from

NodePen was created by [Chuck Driesler](https://github.com/cdriesler), and this repo is a fork of the original, [nodepen/nodes](https://github.com/nodepen/nodes). The editor's design, the document format and most of the React code are the original's. Thank you, Chuck!

This fork overhauls the structure of the original: it splits the code into a shared core, a React package and a new Nuxt layer, and makes the look themeable. It isn't intended to be merged into the original repo any time soon, so the two will differ. For the original NodePen, go to [nodepen/nodes](https://github.com/nodepen/nodes).

## How the editor works

The editor draws a Grasshopper script and lets people change it. It doesn't run the script, save it or talk to a server. Your app does that, so everything goes through the editor's props and events:

```mermaid
flowchart LR
    editor[NodePen editor]
    app[Your app]
    server[Your compute server]
    app -- "document, templates, solution" --> editor
    editor -- "changed document" --> app
    app -- document --> server
    server -- solution --> app
```

**Three things go in.** All three are plain JSON:

| Data | What it is | Where it comes from |
| --- | --- | --- |
| [`document`](src/packages/core/types/Document.ts) | The script: its nodes, wires, groups and the values people typed | Your storage |
| [`templates`](src/packages/core/types/templates/NodeTemplate.ts) | The components that exist, with their names, inputs and outputs. A node only holds the id of its template | A file or your server |
| [`solution`](src/packages/core/types/solution/DocumentSolutionData.ts) | The results of running the script: the data in each port, messages, and a link to the 3D model | Your compute server |

**One thing comes out: the document.** One edit goes like this:

1. Someone moves a slider. The editor changes its own copy at once and, if the edit can change results, marks the current ones as out of date.
2. When the edit is finished, the editor gives your app the whole new document.
3. Your app keeps it and passes it back in as `document`. For undo, it passes in an older one, because the editor has no history.
4. Your app sends the document to a compute server, and sets `solution` to `null` while it waits. The old results stay visible, marked as out of date.
5. The answer goes in as the new `solution`, with a new `solutionId`. The editor shows its data, messages and 3D model.

Moving a node also gives you a new document, so a new document doesn't always mean new results.

The names in each version:

| | Nuxt, `<NodePenEditor>` | React, `<NodesApp>` |
| --- | --- | --- |
| **In** | | |
| Script, components, results | `document`, `templates`, `solution` | The same |
| Rhino files to show | `attachments` | `attachments` |
| What other people are doing | `presence` | `presence` |
| Turn editing off | `:editable="false"` | `flags={{ isEditable: false }}` |
| **Out** | | |
| The document after an edit | `update:document` | `onSaveDocument`, in `state.document` |
| Someone pressed undo or redo | `undo`, `redo` | `onUndo`, `onRedo` |
| Someone pressed "Launch script" | `run` | `onClickRunDocument` |
| Someone added or removed a port | `port-added`, `port-removed` | `onPortAdded`, `onPortRemoved` |
| What this person is doing | `activity` | `onCursorMove`, `onCameraMove`, `onSelectionUpdated` and others |

The [Nuxt](src/packages/nuxt/README.md) and [React](src/packages/react/README.md) guides have the code.

## Run scripts with the converter

[node-pen-converter](https://github.com/Adaptive-Network/node-pen-converter) is a .NET library that turns a NodePen document into a Grasshopper file, and into a request for [Rhino.Compute](https://github.com/mcneel/compute.rhino3d). The repo is private, so the link only works if you have access to it.

The two repos don't depend on each other's code. They share two JSON formats: the document and the templates. Together they can run a script like this:

```mermaid
flowchart TB
    plugin[Grasshopper plugin] -- "template exporter" --> templates[templates.json]
    templates --> editor[NodePen editor]
    templates --> converter[node-pen-converter]
    editor -- document --> converter
    converter -- "Grasshopper file" --> compute[Rhino.Compute]
    compute -- results --> build["Your server builds the solution"]
    build -- solution --> editor
```

| Step | Who does it |
| --- | --- |
| Write `templates.json` for your own plugin's components | The converter repo's template exporter. It is still in [a pull request](https://github.com/Adaptive-Network/node-pen-converter/pull/1) there. It doesn't cover Grasshopper's own components |
| Edit the script | The editor, in this repo |
| Send the document to your server | Your app |
| Turn it into a Grasshopper file and a Compute request | The converter |
| Run it | Rhino.Compute |
| **Turn Compute's answer into a `solution`** | **Your server. Neither repo does this yet** |

For that last step, the converter's `Outputs` list says which node and port each result belongs to. By default these are only the outputs pinned in the script controls. Convert with `OutputSelection.All` to get the data for every node. Put the values in `nodeSolutionData`, under that node and port. Geometry goes in a separate JSON file in the display format of [Selva](https://selvadev.com/), and `solutionModelUrl` is the link to it.

Give the editor and the converter the same templates, because the converter takes names and port types from them. It can't convert Grasshopper 2 documents or clusters, and it hasn't been tested with a real Compute server yet. Its README lists the other limits.

## Run locally

Check out the repo and run:

```
npm i
npm run build
npm run preview     # React
npm run dev:nuxt    # Nuxt
```

These open a minimal preview site for each version and allow you to work with a limited set of nodes. This is _offline_ and _viewer-only_, so no solutions will run. This is useful for testing changes to node graphics and interactions, or passing your own `templates` and `document` shapes.

## Layout

All source code is in `src/packages`. Each folder is an npm workspace and a package of its own:

| Folder | Package | What it is |
| --- | --- | --- |
| [`core`](src/packages/core/README.md) | `@adaptive-network/nodepen-core` | What both versions share: the store, document types, layout maths, theme and 3D view. It has no React or Vue in it |
| [`react`](src/packages/react/README.md) | `@adaptive-network/nodepen-react` | The React version, built on `core` |
| [`nuxt`](src/packages/nuxt/README.md) | `@adaptive-network/nodepen-nuxt` | The Nuxt layer, built on `core` |

## Install

The packages are private, in the GitHub Packages registry of the Adaptive-Network organization. Tell npm where that scope lives:

```ini
# .npmrc, next to the app's package.json
@adaptive-network:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

`NODE_AUTH_TOKEN` is a classic personal access token with the `read:packages` scope, from someone who can read the packages. Keep the token itself out of git. Then:

```sh
npm install @adaptive-network/nodepen-nuxt @adaptive-network/nodepen-core   # or nodepen-react
```

Install the core too if your own code imports from it, and keep it on the same version as the other one. Two cores in one app would mean two stores.

## Publish

1. Run `npm run set-version 1.1.0`, then `npm install`, and merge that into `main`. It gives all three packages the same version. Version 1.0.0 is already set, so skip this for the first release.
2. [Create a release](https://github.com/Adaptive-Network/nodepen-nodes/releases/new) on `main` with the tag `v1.1.0`, and publish it. A draft does nothing until you publish it.

The `publish` workflow then tests, builds and publishes all three. If the tag and the version in the packages differ, it stops before it publishes anything.

For a **pre-release**, use a version such as `1.1.0-beta.1` and tick "Set as a pre-release". Apps only get it when they ask for it, with `@next` or the exact version.

If a run fails halfway, run its failed job again: it skips what is already published. A published version can't be changed, so a fix needs a new one.

## Schema

A NodePen document is a JSON description of nodes, each with a reference to their "template" by id. Start from [`Document.ts`](src/packages/core/types/Document.ts) to understand the shape of each.

While the schema borrows some naming and conventions from Grasshopper, it is capable of describing (and, eventally, being converted to) any other graph format. Give it a try with yours. (:

## Project notes

The `lat.md` folder explains how the code works and why, with links into the source. It uses [lat.md](https://www.lat.md/), which you install once per machine:

```
npm i -g lat.md@0.13.14
lat init
```

`lat init` sets up your coding agent. Those files stay on your machine. Run `lat check` after you change the notes or rename something they link to, and `lat search "how are edits saved"` to find a note.

## Skills for your coding agent

The `skills` folder teaches a coding agent to use NodePen in your app: `nodepen-editor` adds the editor and connects it to your data, `nodepen-documents` creates and changes documents in code, and `nodepen-theming` changes the look. Install them from the root of your app, with the path to your checkout of this repo:

```
npx skills add ../nodepen-nodes
```

They cover the Nuxt layer first, with a short guide for React.

## Attribution

This section is from the original README, in Chuck's own words.

NodePen was not built alone: it's built on years of iterations and conversations at the pub and daydreaming at conferences with friends and colleagues in the industry about what Grasshopper can be. Some of its best ideas came from people who have contributed no code, and I'd like to list some here:

**Julian Raabe** for all things touchscreen, on-prem, and for introducing me to...

**Felix Brunold** for the [Selva](https://selvadev.com/) viewer and format, which drives all 3D geometry and interactions.

**Puja Bhagat** for suggesting various "re-displays" of the graph, like collapsing groups into a "meta" flow chart of the graph's logic.

**Ivneet Singh** for pushing search to include more than components, including the content of panels or other commentary throughout the graph.

**Maxime Fouillat** for @mentions in panels and the giggle it got out of me.

### Lore

The earliest drafts of NodePen c. 2019 included the ["RestHopper"](https://github.com/RESThopper/resthopper.grasshopper) headless Grasshopper prototype developed at the [2018 AEC Tech Hackathon](http://core.thorntontomasetti.com/aec-tech-2018/aec-tech-2018-hackathon/2018-aec-tech-hackathon-github-repos/).

A previous version of NodePen was online c. 2022 for some time, thanks to a generous sponsorship from [Glide](https://www.glideapps.com/). It didn't work out! But there's some [fun videos](https://www.youtube.com/watch?v=CBJz96WdOvw) out there from the try.

### Legal

Rhinoceros and Grasshopper are registered trademarks of [Robert McNeel & Associates](https://www.rhino3d.com).


