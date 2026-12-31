import React from 'react'
import type { ContextMenu } from '@adaptive-network/nodepen-core'
import { useStore } from '$'
import { AddNodeContextMenu, DocumentContextMenu, DocumentCanvasContextMenu, NodeContextMenu, PortContextMenu } from './context-menus'
import { CursorContainer } from './cursors'
import { shallowEntries } from './utils'
import { ActiveMenuContext } from './common/ActiveMenuContext'
import { NodeTemplateSummaryTooltip, PortTooltip } from './tooltips'
import { useCursorState } from './cursors/hooks'
import { ProgressBarTooltip } from './tooltips/progress-bar-tooltip'
import { PortValueContextMenu } from './context-menus/port-value-context-menu'
import { PortLabelContextMenu } from './context-menus/port-label-context.menu/PortLabelContextMenu'
import { PortDisconnectContextMenu } from './context-menus/port-disconnect-context-menu'
import { NumberSliderContextMenu } from './context-menus/number-slider-context-menu'
import { GenericTextTooltip } from './tooltips/generic-text/GenericTextTooltip'
import { ValueListContextMenu } from './context-menus/value-list-context-menu'
import { ValueListOptionsContextMenu } from './context-menus/value-list-options-context-menu'
import { ColorSwatchContextMenu } from './context-menus/color-swatch-context-menu'
import { ColorParameterContextMenu } from './context-menus/color-parameter-context-menu'
import { GradientContextMenu } from './context-menus/gradient-context-menu'
import { GraphMapperContextMenu } from './context-menus/graph-mapper-context-menu'
import { GroupContextMenu } from './context-menus/group-context-menu'
import { ClusterContextMenu } from './context-menus/cluster-context-menu'

const ActiveMenu = ({ menu }: { menu: ContextMenu }) => {
    const contextType = menu.context.type

    switch (contextType) {
        case 'add-node': {
            return <AddNodeContextMenu position={menu.position} />
        }
        case 'document': {
            return <DocumentContextMenu position={menu.position} context={menu.context} />
        }
        case 'document-canvas': {
            return <DocumentCanvasContextMenu position={menu.position} context={menu.context} />
        }
        case 'node': {
            return <NodeContextMenu position={menu.position} context={menu.context} />
        }
        case 'port': {
            return <PortContextMenu position={menu.position} context={menu.context} />
        }
        case 'port-value': {
            return <PortValueContextMenu position={menu.position} context={menu.context} />
        }
        case 'port-label': {
            return <PortLabelContextMenu position={menu.position} context={menu.context} />
        }
        case 'port-disconnect': {
            return <PortDisconnectContextMenu position={menu.position} context={menu.context} />
        }
        case 'number-slider-value': {
            return <NumberSliderContextMenu context={menu.context} />
        }
        case 'value-list': {
            return <ValueListContextMenu position={menu.position} context={menu.context} />
        }
        case 'value-list-options': {
            return <ValueListOptionsContextMenu position={menu.position} context={menu.context} />
        }
        case 'color-swatch': {
            return <ColorSwatchContextMenu position={menu.position} context={menu.context} />
        }
        case 'color-parameter': {
            return <ColorParameterContextMenu position={menu.position} context={menu.context} />
        }
        case 'gradient': {
            return <GradientContextMenu position={menu.position} context={menu.context} />
        }
        case 'graph-mapper': {
            return <GraphMapperContextMenu position={menu.position} context={menu.context} />
        }
        case 'group': {
            return <GroupContextMenu position={menu.position} context={menu.context} />
        }
        case 'cluster': {
            return <ClusterContextMenu position={menu.position} context={menu.context} />
        }
        default: {
            console.log(`🐍 Unhandled context menu type [${contextType}]`)
            return null
        }
    }
}

const TransientElementOverlay = () => {
    const cursor = useCursorState()
    const menus = useStore((state) => Object.entries(state.registry.contextMenus), shallowEntries)
    const tooltips = useStore((state) => Object.entries(state.registry.tooltips), shallowEntries)

    return (
        <div className="np-w-full np-h-full np-pointer-events-none np-relative">
            <CursorContainer cursor={cursor} />
            {/* What opens last is on top, so a tooltip would cover a menu. */}
            {menus.length === 0 && tooltips.map(([key, tooltip]) => {
                const contextType = tooltip.context.type

                switch (contextType) {
                    case 'node-template-summary': {
                        return (
                            <NodeTemplateSummaryTooltip
                                key={`node-template-summary-tooltip`}
                                tooltipKey={key}
                                configuration={tooltip.configuration}
                                context={tooltip.context}
                            />
                        )
                    }
                    case 'port': {
                        return (
                            <PortTooltip
                                key={`port-tooltip`}
                                tooltipKey={key}
                                configuration={tooltip.configuration}
                                context={tooltip.context}
                            />
                        )
                    }
                    case 'generic-text': {
                        return (
                            <GenericTextTooltip
                                key={`generic-text-tooltip`}
                                tooltipKey={key}
                                config={tooltip.configuration}
                                context={tooltip.context}
                            />
                        )
                    }
                    case 'progress-bar': {
                        return (
                            <ProgressBarTooltip
                                key="progress-bar-tooltip"
                                tooltipKey={key}
                                configuration={tooltip.configuration}
                                context={tooltip.context}
                            />
                        )
                    }
                    default: {
                        console.log(`🐍 Unhandled tooltip type [${contextType}]`)
                        return null
                    }
                }
            })}
            {menus.map(([key, menu]) => (
                // The position makes a new menu for every place that you open one.
                <ActiveMenuContext key={`${key}-${menu.position.x}-${menu.position.y}`} value={{ key, menu }}>
                    <ActiveMenu menu={menu} />
                </ActiveMenuContext>
            ))}
        </div>
    )
}

export default React.memo(TransientElementOverlay)
