# Document

A document is plain JSON that describes a graph: nodes, groups, clusters and script controls, each by id. It borrows names from Grasshopper, but the format can describe other graphs.

[[src/packages/core/types/Document.ts#Document]] is the root type. The app owns the document; the editor works on a copy in the [[store]].

## Nodes and templates

A [[src/packages/core/types/DocumentNode.ts#DocumentNode]] is one placed instance. What it is, with its name, inputs and outputs, comes from a template that the app passes in and that the node names by id.

Position and size are in world units. Port anchors are offsets from the node's position, so moving a node moves its ports with it.

## Ports

A node maps the id of each port to its order. At first, the order is also the port's place in the template, which gives its name and type.

Adding or removing a port breaks that link, so just before the first such change [[src/packages/core/utils/ports/getNodePortTemplate.ts#recordTemplateIndices]] writes a `templateIndex` into the configuration of each port on that side. A port that the user added gets `null`. Nodes that nobody changed this way have no index.

Look up a port's template with [[src/packages/core/utils/ports/getNodePortTemplate.ts#getNodePortTemplate]], never by its order. It describes an added port by its own configuration, which the app fills in.

## Wires

There is no list of wires. Each node keeps the sources of its own inputs, so a wire is an entry that names an output port under the input that it feeds.

[[src/packages/core/utils/wires/getWirePath.ts#getWirePath]] works out the curve between two ports.

## Arranging

Arranging places nodes in columns that follow their wires from left to right, and keeps groups apart. It only runs when the user asks, and moves the selection, or everything when fewer than two nodes are selected.

[[src/packages/core/utils/layout/getArrangedPositions.ts#getArrangedPositions]] gives the graph to dagre. Groups become dagre's nested boxes. NodePen's groups can also overlap, so a node that is in several counts for the smallest one.

Dagre doesn't know where ports are. So afterwards [[src/packages/core/utils/layout/untanglePorts.ts#untanglePorts]] swaps nodes in a column when that makes their wires straighter.

The middle of the nodes stays where it was. When the result doesn't fit in the view, [[src/packages/core/store/utils/revealNodes.ts#revealNodes]] moves the camera and zooms out.

The store's `arrangeNodes` action applies the result as one save, and so as one undo step. Only the Nuxt layer has a menu item for it, when you right-click the canvas.

## Instructions

Instructions tell someone what to do in the editor, in order: add a component, click a node or a port, or connect two ports. They are data beside the document, and the app keeps them.

An [[src/packages/core/types/Instruction.ts#Instruction]] names a node by its id and template, and a port by its place among the inputs or outputs, because port ids differ between copies of a component. It can have a text of its own. Without one, [[src/packages/core/utils/instructions/instructions.ts#getInstructionText]] describes the action.

Adding a component has two forms, in `via`: dragging it out of the library, or double-clicking the canvas and searching for it. This only changes the text and the demonstration. Adding it the other way counts as well, because the document is the same.

Whether one is done follows from the document, so nobody has to store progress. A click leaves no trace, so it only counts at the moment it happens.

### Finding the nodes

Everyone follows instructions in their own copy of the script. Nodes that were in it from the start have the same id there, but a node that someone adds gets a new one.

So [[src/packages/core/utils/instructions/instructions.ts#findInstructionNodes]] finds added nodes by their component, in the order of the instructions. It needs the ids of the nodes that were there from the start, to tell which ones were added.

### Following one

[[src/packages/core/store/utils/followInstruction.ts#followInstruction]] does an instruction for the user. Its result goes in the document, where the next instruction needs it, and can be undone like any edit.

### Recording

Instructions can be made by comparing two documents, so an app can record what someone does. New components come from left to right, and each wire as soon as both of its ends are there.

[[src/packages/core/utils/instructions/instructions.ts#getInstructionsBetween]] gives the instructions, and [[src/packages/core/utils/instructions/instructions.ts#applyInstructions]] follows them in a copy of the document. Changed values, removals and moves are not recorded. A document doesn't tell how a component was added, so an app that wants `via` listens to the editor's `node-added` event.

## Node types

How a node looks and behaves depends on its template. [[src/packages/core/utils/templates/getNodeTypeForTemplate.ts#getNodeTypeForTemplate]] turns a template into a type, and each version has one component per type.

It knows special components by the ids in [[src/packages/core/constants.ts#COMPONENTS]], for both Grasshopper 1 (`GH`) and Grasshopper 2 (`GHZ`). A template that is missing gives `unknown`.

## Provisional nodes

A node that is still being placed or copied is marked as provisional. It is drawn, but saved documents leave it out, and loading a new document keeps it.

This lets someone else's change arrive while you drag a new component out of the library. See [[store#Saving]].

## Solution

A solution is the result of running the document on a compute server: values per port and a model to show. The editor never computes one. It marks the current one as expired and lets the app fetch the next.

[[src/packages/core/store/utils/expireSolution.ts#expireSolution]] does both: it sets the flags at once and saves the document. Use it for edits that can change results, and a plain save for the rest, such as moving a node.
