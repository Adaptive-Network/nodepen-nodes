---
lat:
  require-code-mention: true
---
# Tests

Behaviour that is easy to break without noticing. Each section is covered by one test, which names it in a comment. The other tests are not listed here.

## Store

How the shared state behaves, whichever framework reads it.

### Unchanged nodes keep their identity

A change replaces only the node that it touched. Both versions compare references to decide what to redraw, so this keeps large graphs fast.

### Selection follows the document

Loading a document deselects nodes that it no longer has, so that no action can reach a deleted node.

### Placement survives a load

A node that is still being placed stays when a new document arrives, so that other people can edit while you place it.

### Saves leave out provisional nodes

A saved document has no nodes that are still being placed, because the user can still cancel them.

### Wire edits expire the solution

Connecting ports marks the solution as expired and saves, because the results no longer match the graph.

### Ports keep their template

Removing or adding a port leaves the names and types of the later ones as they were, although their order changes.

### Updates apply once per frame

Only the last update for each key applies, once per frame, so that fast pointer moves do not queue up.

### Showing a node changes nothing else

Bringing nodes into view moves the camera. It keeps the selection, saves nothing, and ignores nodes that are gone.

### Nodes under a panel are out of view

A node that the components sidebar covers counts as hidden, and comes to the middle of the part that is free.

### Nodes fit beside the sidebar of a narrow canvas

When the components sidebar opens on a narrow canvas, the camera zooms out until every node that was in view is again.

### Read-only shortcuts

With editing off, only shortcuts that leave the document alone work.

## Arranging

The automatic layout of nodes, which is done by dagre.

### Wires run from left to right

Every node is to the right of the nodes that feed it, and no two nodes overlap.

### Sources follow the order of the ports

Nodes that feed one node are in the order of its ports, so that their wires don't cross.

### Groups stay apart

No other node ends up inside the box of a group, also when a group is inside another.

### Arranging twice changes nothing

The second result equals the first, around the same middle, so that the graph doesn't creep across the canvas.

### Arranging saves once

It is one save without a new solution, and no save at all when every node is already in place.

### Only the selection moves

With two or more nodes selected, the others stay where they are.

## Instructions

Making instructions from two documents, and following them in another copy of the script.

### Wires come after both of their nodes

Recorded instructions add components from left to right, and connect each wire once both ends are there.

### Added nodes are found by their component

A node that someone adds has another id than in the instructions, and is still recognised. Nodes that were there from the start don't count as added.

### Only the right wire counts

Connecting to another input than the instruction asks for does not complete it.

### Coming back goes on where you were

Someone who reloads continues after the last instruction that the document has the result of, also when a click came before it.

### Results stay for the next instruction

An instruction that the editor does for someone is saved in the document once, so that the next one can connect to what it added.

## Theme

That the copies of the theme stay equal.

### Colours match between CSS and code

The colours in the stylesheet and in the code are equal, in the default and dark themes, so that the 3D view matches the canvas.

### Wide fonts shrink to fit

Text in a font that is wider than the default gets smaller until it fits, while a long text in a normal font keeps its size.

### Port icons match between versions

Each port icon in the Nuxt layer has the same shapes as the React component, which is where upstream changes them.

## Nuxt layer

What the Vue bindings add on top of the shared store.

### Store objects are not proxied

Components get the store's own objects. A proxy would break the reference checks and slow down large documents.

### Clicks do not save

Pressing a node without moving it does not save, so that selecting does not add a step to the undo history.

### Cancelled drags are undone

When the browser cancels the pointer, the selection goes back to where it was.

### Remote drags hold their place

After someone else drops a node, it stays there until the document has the result, instead of jumping back.

### Libraries follow Grasshopper

The sidebar has Grasshopper's tabs in its own order and then those of plugins. It finds components by a part of their name or keywords.

### Menus act on the current selection

A menu entry uses the selection of the moment that you choose it, because the selection can change while the menu is open.
