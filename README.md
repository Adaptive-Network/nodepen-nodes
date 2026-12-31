<img src="np-banner.png" >

NodePen is a web client for Grasshopper. This repo contains its node editor, as a React package and a Nuxt layer that share one core.

## Where this comes from

NodePen was created by [Chuck Driesler](https://github.com/cdriesler), and this repo is a fork of the original, [nodepen/nodes](https://github.com/nodepen/nodes). The editor's design, the document format and most of the React code are the original's. Thank you, Chuck!

This fork overhauls the structure of the original: it splits the code into a shared core, a React package and a new Nuxt layer, and makes the look themeable. It isn't intended to be merged into the original repo any time soon, so the two will differ. For the original NodePen, go to [nodepen/nodes](https://github.com/nodepen/nodes).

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

1. `npm run set-version 1.1.0`, then `npm install`, and merge that into `main`. It gives all three packages the same version.
2. Start the `publish` workflow from the Actions tab.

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


