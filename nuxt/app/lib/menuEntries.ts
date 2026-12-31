import {
    COMPONENTS,
    getClusterByNodeInstanceId,
    getGenericParameterPortTemplate,
    getNodeTypeForTemplate,
    getPortConnections,
    getPortTemplate,
    getValueListConfig,
    internalCallbacksRef,
    PARAMS,
    saveDocument,
    store,
    tryGetTemplate,
} from '@nodepen/nodes/core'
import type {
    DocumentNode,
    GenericConfiguration,
    GraphMapperConfig,
    GraphMapperGraphType,
    NodeTemplate,
    PortAccess,
    ValueListConfig,
} from '@nodepen/nodes/core'
import type { FormName, MenuTarget } from '../composables/useNodesPopup'
import { editGroup, editNode } from './edit'
import type { FlagName, IconName } from './icons'

export type MenuEntry =
    | { type: 'header'; label: string; template?: NodeTemplate; portType?: string }
    | { type: 'divider' }
    | {
          type: 'item'
          label: string
          icon?: IconName
          flag?: FlagName
          portType?: string
          /** Leave out on an item that you can't check. */
          isChecked?: boolean
          onSelect: () => void
      }
    | { type: 'submenu'; label: string; icon: IconName; entries: MenuEntry[]; emptyLabel: string }

/** Opens another popup where the menu was. */
type Open = (popup: { type: 'form'; form: FormName; id: string } | { type: 'text'; field: 'label' | 'value'; nodeId: string; portId: string }) => void

const DIVIDER: MenuEntry = { type: 'divider' }

const getState = () => store.getState()

const getPinEntry = (kind: 'input' | 'output', nodeInstanceId: string): MenuEntry => {
    const { dispatch, document } = getState()

    // The port has the same name as its direction on every node that you can pin.
    const isPinned = Object.values(document.controls[kind]).some(
        ({ ref }) => ref.nodeInstanceId === nodeInstanceId && ref.portInstanceId === kind
    )

    return isPinned
        ? { type: 'item', label: `Remove from ${kind}s`, icon: 'unpin', onSelect: () => dispatch.removeControl(kind, nodeInstanceId, kind) }
        : { type: 'item', label: `Add to ${kind}s`, icon: 'pin', onSelect: () => dispatch.addControl(kind, nodeInstanceId, kind) }
}

const getCanvasEntries = (): MenuEntry[] => {
    const setVisible = (isVisible: boolean) => () => {
        getState().dispatch.apply((state) => {
            for (const id of state.registry.selection.nodes) {
                const node = state.document.nodes[id]

                if (node) {
                    node.status.isVisible = isVisible
                }
            }

            saveDocument(state)
        })
    }

    return [
        { type: 'item', label: 'Show selection', icon: 'show', onSelect: setVisible(true) },
        { type: 'item', label: 'Hide selection', icon: 'hide', onSelect: setVisible(false) },
    ]
}

const getToggleEntries = (node: DocumentNode, template: NodeTemplate): MenuEntry[] => {
    const values = (node.nodeConfiguration as GenericConfiguration | undefined)?.toggles

    return template.toggles.flatMap(({ mode, items }) =>
        items.map(({ value, label }): MenuEntry => ({
            type: 'item',
            label,
            isChecked: values?.[value] === true,
            onSelect: () =>
                editNode(node.instanceId, (current) => {
                    const config = (current.nodeConfiguration ??= { toggles: {} }) as GenericConfiguration

                    if (mode === 'radio') {
                        for (const item of items) {
                            config.toggles[item.value] = item.value === value
                        }
                    } else {
                        config.toggles[value] = !config.toggles[value]
                    }
                }),
        }))
    )
}

const getComponentEntries = (node: DocumentNode, template: NodeTemplate, isScript: boolean): MenuEntry[] => {
    const { instanceId: id, status } = node
    const toggles = getToggleEntries(node, template)

    return [
        { type: 'header', label: template.name, template },
        ...(isScript
            ? [{
                  type: 'item',
                  label: 'Edit script',
                  icon: 'code',
                  onSelect: () => getState().callbacks.onOpenScriptEditor?.(getState(), { nodeInstanceId: id }),
              } satisfies MenuEntry]
            : []),
        {
            type: 'item',
            label: status.isVisible ? 'Hide component' : 'Show component',
            icon: status.isVisible ? 'hide' : 'show',
            onSelect: () =>
                getState().dispatch.apply((state) => {
                    const current = state.document.nodes[id]

                    if (current) {
                        current.status.isVisible = !current.status.isVisible
                        saveDocument(state)
                    }
                }),
        },
        ...(toggles.length > 0 ? [DIVIDER, ...toggles] : []),
    ]
}

const getParameterEntries = ({ instanceId: id }: DocumentNode, template: NodeTemplate, open: Open): MenuEntry[] => {
    const pins = [getPinEntry('input', id), getPinEntry('output', id)]

    if (template.guid === COMPONENTS.GH.COLOR) {
        return [
            ...pins,
            { type: 'item', label: 'Pick color', icon: 'color', onSelect: () => open({ type: 'form', form: 'color', id }) },
        ]
    }

    const { typeName } = getGenericParameterPortTemplate(template, 'input')
    const isOneOf = (types: readonly string[]): boolean => types.includes(typeName)

    const openText = (field: 'label' | 'value') => () => open({ type: 'text', field, nodeId: id, portId: 'input' })

    const pickFile = async (): Promise<void> => {
        try {
            const file = await getState().callbacks.onPickFile?.(getState(), { nodeInstanceId: id, portInstanceId: 'input' })

            if (file) {
                getState().dispatch.setFileValue(id, 'input', file)
            }
        } catch (error) {
            console.warn('NodePen: could not pick a file.', error)
        }
    }

    return [
        { type: 'item', label: 'Set label', icon: 'label', onSelect: openText('label') },
        ...(isOneOf(PARAMS.PRIMITIVE)
            ? [{ type: 'item', label: `Set ${typeName} value`, icon: 'value', onSelect: openText('value') } satisfies MenuEntry]
            : []),
        ...(isOneOf(PARAMS.GEOMETRY) && internalCallbacksRef.zoomToExtents
            ? [{
                  type: 'item',
                  label: typeName === 'geometry' ? 'Pick geometry' : `Pick ${typeName} geometry`,
                  icon: 'select',
                  onSelect: () => getState().dispatch.startModelSelection(id, 'input', typeName),
              } satisfies MenuEntry]
            : []),
        ...(template.guid === COMPONENTS.GH.FILE_PATH && getState().callbacks.onPickFile
            ? [{ type: 'item', label: 'Pick file', icon: 'file', onSelect: () => void pickFile() } satisfies MenuEntry]
            : []),
        DIVIDER,
        ...(isOneOf([...PARAMS.PRIMITIVE, ...PARAMS.GEOMETRY, ...PARAMS.SPECIAL]) ? pins : pins.slice(1)),
    ]
}

const GRAPHS: { type: GraphMapperGraphType; label: string; grips: GraphMapperConfig['grips'] }[] = [
    { type: 'linear', label: 'Linear', grips: [{ x: 0.25, y: 0.25 }, { x: 0.75, y: 0.75 }] },
    { type: 'bezier', label: 'Bezier', grips: [{ x: 0, y: 0 }, { x: 0.25, y: 0.25 }, { x: 0.75, y: 0.75 }, { x: 1, y: 1 }] },
]

const getGraphEntries = (node: DocumentNode, template: NodeTemplate): MenuEntry[] => {
    const current = (node.nodeConfiguration as GraphMapperConfig | undefined)?.graphType

    return [
        { type: 'header', label: template.name, template },
        ...GRAPHS.map(({ type, label, grips }): MenuEntry => ({
            type: 'item',
            label,
            isChecked: type === current,
            onSelect: () => {
                // Choosing the same type again should not reset the graph.
                if (current && type !== current) {
                    editNode(node.instanceId, ({ nodeConfiguration }) => {
                        Object.assign(nodeConfiguration as GraphMapperConfig, { graphType: type, grips: structuredClone(grips) })
                    })
                }
            },
        })),
    ]
}

const getClusterEntries = (nodeId: string): MenuEntry[] | null => {
    const cluster = getClusterByNodeInstanceId(getState().document, nodeId)

    if (!cluster) {
        return null
    }

    const context = { clusterInstanceId: cluster.instanceId }

    return [
        { type: 'item', label: 'Edit cluster', icon: 'edit', onSelect: () => getState().callbacks.onEditCluster?.(getState(), context) },
        ...(cluster.ref === null
            ? []
            : [DIVIDER, {
                  type: 'item',
                  label: 'View script',
                  icon: 'show',
                  onSelect: () => getState().callbacks.onViewCluster?.(getState(), context),
              } satisfies MenuEntry]),
    ]
}

const getNodeEntries = (id: string, open: Open): MenuEntry[] | null => {
    const node = getState().document.nodes[id]
    const template = node && tryGetTemplate(node.templateId)

    if (!node || !template) {
        return null
    }

    const openForm = (form: FormName) => () => open({ type: 'form', form, id })

    switch (getNodeTypeForTemplate(template)) {
        case 'generic-node':
        case 'expression':
        case 'relay':
            return getComponentEntries(node, template, false)
        case 'script':
            return getComponentEntries(node, template, true)
        case 'generic-parameter':
            return getParameterEntries(node, template, open)
        case 'number-slider':
        case 'md-slider':
        case 'boolean-toggle':
            return [getPinEntry('input', id)]
        case 'value-list':
            return [getPinEntry('input', id), { type: 'item', label: 'Edit options', icon: 'edit', onSelect: openForm('value-list') }]
        case 'color-swatch':
            return [getPinEntry('input', id), { type: 'item', label: 'Pick color', icon: 'color', onSelect: openForm('color') }]
        case 'color-gradient':
            return [{ type: 'item', label: 'Edit gradient', icon: 'gradient', onSelect: openForm('gradient') }]
        case 'graph-mapper':
            return getGraphEntries(node, template)
        case 'cluster':
            return getClusterEntries(id)
        default:
            return getCanvasEntries()
    }
}

const getDisconnectEntry = ({ nodeId, portId, direction }: MenuTarget & { type: 'port' }): MenuEntry => {
    const { document, templates } = getState()

    return {
        type: 'submenu',
        label: 'Disconnect',
        icon: 'close',
        emptyLabel: 'No connections',
        entries: getPortConnections(document, templates, nodeId, portId, direction).map(({ input, output, meta }) => ({
            type: 'item',
            label: meta.label,
            portType: meta.typeName,
            onSelect: () =>
                editNode(input.nodeInstanceId, ({ sources }) => {
                    sources[input.portInstanceId] = (sources[input.portInstanceId] ?? []).filter(
                        (source) =>
                            source.nodeInstanceId !== output.nodeInstanceId || source.portInstanceId !== output.portInstanceId
                    )
                }),
        })),
    }
}

const ACCESS: { access: PortAccess; label: string }[] = [
    { access: 'item', label: 'Item access' },
    { access: 'list', label: 'List access' },
    { access: 'tree', label: 'Tree access' },
]

const getPortEntries = (target: MenuTarget & { type: 'port' }, open: Open): MenuEntry[] | null => {
    const { nodeId, portId, direction } = target
    const { dispatch, document, templates } = getState()

    const node = document.nodes[nodeId]
    const template = node && tryGetTemplate(node.templateId)

    if (!node || !template || !(portId in node[`${direction}s`])) {
        return null
    }

    const type = getNodeTypeForTemplate(template)

    const flagEntry = (flag: FlagName, label: string): MenuEntry => ({
        type: 'item',
        label,
        flag,
        onSelect: () => dispatch.toggleFlag(nodeId, portId, flag),
    })

    const flagEntries = [flagEntry('flatten', 'Flatten'), flagEntry('graft', 'Graft'), flagEntry('simplify', 'Simplify')]

    if (type === 'cluster') {
        return flagEntries
    }

    if (type !== 'generic-node' && type !== 'expression' && type !== 'script') {
        // These nodes have one menu for the whole node.
        return getNodeEntries(nodeId, open)
    }

    const { name, nickName, typeName } = getPortTemplate(document, Object.values(templates), {
        nodeInstanceId: nodeId,
        portInstanceId: portId,
        direction,
    })

    const access = node.portConfigurations[portId]?.access ?? 'item'

    return [
        { type: 'header', label: `${name} (${nickName})`, portType: typeName },
        { type: 'item', label: 'Set label', icon: 'label', onSelect: () => open({ type: 'text', field: 'label', nodeId, portId }) },
        DIVIDER,
        // There is nothing to zoom to without a 3D view.
        ...(direction === 'output' && internalCallbacksRef.zoomToExtents
            ? [{
                  type: 'item',
                  label: 'Zoom to output',
                  icon: 'search',
                  onSelect: () => internalCallbacksRef.zoomToExtents?.(nodeId, portId),
              } satisfies MenuEntry, DIVIDER]
            : []),
        ...flagEntries,
        ...(typeName === 'curve' || typeName === 'surface' ? [DIVIDER, flagEntry('reparameterize', 'Reparameterize')] : []),
        ...(type === 'script' && direction === 'input'
            ? [DIVIDER, ...ACCESS.map((option): MenuEntry => ({
                  type: 'item',
                  label: option.label,
                  isChecked: option.access === access,
                  onSelect: () =>
                      editNode(nodeId, ({ portConfigurations }) => {
                          const configuration = portConfigurations[portId]

                          if (configuration) {
                              configuration.access = option.access
                          }
                      }),
              }))]
            : []),
        DIVIDER,
        getDisconnectEntry(target),
    ]
}

const getOptionEntries = (id: string): MenuEntry[] | null => {
    const node = getState().document.nodes[id]

    return node
        ? getValueListConfig(node).items.map(({ name, isSelected }, i) => ({
              type: 'item',
              label: name,
              isChecked: isSelected,
              onSelect: () =>
                  editNode(id, ({ nodeConfiguration }) => {
                      ;(nodeConfiguration as ValueListConfig).items.forEach((item, j) => {
                          item.isSelected = i === j
                      })
                  }),
          }))
        : null
}

const getGroupEntries = (id: string, open: Open): MenuEntry[] | null => {
    const { dispatch, document } = getState()

    if (!document.groups[id]) {
        return null
    }

    const ungroup = (): void =>
        editGroup(id, (_, { document, registry: { selection } }) => {
            delete document.groups[id]
            selection.groups = selection.groups.filter((other) => other !== id)
        })

    return [
        {
            type: 'item',
            label: 'Select group',
            icon: 'select',
            onSelect: () => dispatch.selectNodes(document.groups[id]!.items.nodes.filter((nodeId) => document.nodes[nodeId]), 'set'),
        },
        DIVIDER,
        { type: 'item', label: 'Ungroup', icon: 'ungroup', onSelect: ungroup },
        {
            type: 'item',
            label: 'Add to group',
            icon: 'plus',
            onSelect: () => {
                const { document, registry } = getState()
                const { nodes } = document.groups[id]!.items
                const added = registry.selection.nodes.filter((nodeId) => document.nodes[nodeId] && !nodes.includes(nodeId))

                if (added.length > 0) {
                    editGroup(id, ({ items }) => {
                        items.nodes = [...items.nodes, ...added]
                    })
                }
            },
        },
        {
            type: 'item',
            label: 'Remove from group',
            icon: 'minus',
            onSelect: () => {
                const { document, registry } = getState()
                const { nodes } = document.groups[id]!.items
                const kept = nodes.filter((nodeId) => !registry.selection.nodes.includes(nodeId))

                if (kept.length === 0) {
                    ungroup()
                } else if (kept.length < nodes.length) {
                    editGroup(id, ({ items }) => {
                        items.nodes = kept
                    })
                }
            },
        },
        DIVIDER,
        { type: 'item', label: 'Pick color', icon: 'color', onSelect: () => open({ type: 'form', form: 'color', id }) },
    ]
}

/** What a menu shows, or null when its target is gone. */
export const getMenuEntries = (target: MenuTarget, open: Open): MenuEntry[] | null => {
    switch (target.type) {
        case 'canvas':
            return getCanvasEntries()
        case 'node':
            return getNodeEntries(target.id, open)
        case 'port':
            return getPortEntries(target, open)
        case 'group':
            return getGroupEntries(target.id, open)
        case 'options':
            return getOptionEntries(target.id)
    }
}
