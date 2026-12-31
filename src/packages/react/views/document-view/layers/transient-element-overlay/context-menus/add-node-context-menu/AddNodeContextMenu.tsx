import React, { useCallback, useState, useEffect, useMemo } from 'react'
import { Command, CommandInput, CommandItem, CommandList } from '@ui-sdk/react/command'
import type * as NodePen from '@core/types'
import { useCallbacks, useDispatch, useStore } from '$'
import type { ContextMenu } from '@core/types/overlay'
import { MenuPopover } from '../../common'
import { createInstance, getIconAsImage, applyFallbackIcon, isTemplateVisible } from '@core/utils/templates'
import { isLocked } from '@core/utils/templates/isLocked'
import { useTextSearch } from './hooks'
import { useOverlaySpaceToWorldSpace } from '@/hooks'
import { COLORS } from '@core/constants'
import { expireSolution, addDocumentNode } from '@core/store/utils'
import { createShortcutInstance } from '@core/utils/templates/createShortcutInstance'
import { tryMatchTextSearch, type TemplateMatch } from '@core/utils/templates/tryMatchTextSearch'
import { AgentIcon } from '@/components/icons/AgentIcon'
import { newGuid } from '@core/utils/common'
import { current } from 'immer'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'

type AddNodeContextMenuProps = {
    position: ContextMenu['position']
}

type SearchOption =
    | {
        type: 'add-node'
        template: NodePen.NodeTemplate
    }
    | {
        type: 'add-shortcut'
        match: TemplateMatch
    }
    | {
        type: 'agent-action'
        action: 'ask' | 'edit'
    }

const INPUT_HEIGHT = 40

const getOptionId = (option: SearchOption): string => {
    switch (option.type) {
        case 'add-node':
            return option.template.guid
        case 'add-shortcut':
            return option.match.templateId
        case 'agent-action':
            return option.action
    }
}

export const AddNodeContextMenu = ({ position: eventPosition }: AddNodeContextMenuProps) => {
    const templateLibrary = useStore((state) => state.templates)
    const templates = useMemo(() => Object.values(templateLibrary).filter(isTemplateVisible), [templateLibrary])
    const preferences = useStore((state) => state.ui.preferences)

    const { apply } = useDispatch()
    const { onSelectLockedTemplate } = useCallbacks()

    const enableAgent = useFeatureFlag('enableAgentButton')

    const overlaySpaceToWorldSpace = useOverlaySpaceToWorldSpace()

    const [searchQuery, setSearchQuery] = useState('')

    const [activeSearchQuery, setActiveSearchQuery] = useState<string>()

    const candidates = useTextSearch(templates, activeSearchQuery ?? '', ['name', 'nickName'], 'dice', 0.7)
    const keywordMatches = useMemo(() => {
        return templates.filter((template) => template.keywords.some((keyword) => keyword.toLowerCase() === activeSearchQuery?.toLowerCase()))
    }, [activeSearchQuery])

    useEffect(() => {
        const timeout = setTimeout(() => setActiveSearchQuery(searchQuery), 200)

        return () => clearTimeout(timeout)
    }, [searchQuery])

    const language = useStore((state) => state.document.meta.language)

    const shortcutMatch = useMemo(() => {
        return tryMatchTextSearch(searchQuery ?? '', language)
    }, [searchQuery, templates, language])

    const handleAddNodeFromShortcut = useCallback(() => {
        if (!shortcutMatch) {
            return
        }

        const template = templates.find((t) => t.guid === shortcutMatch.templateId)

        if (!template) {
            return
        }

        if (isLocked(template.guid)) {
            apply((state) => {
                state.registry.contextMenus = {}
                state.registry.tooltips = {}
            })

            onSelectLockedTemplate?.(useStore.getState(), { templateId: template.guid })

            return
        }

        const node = createShortcutInstance(shortcutMatch, template, preferences)

        if (!node) {
            console.log(`Failed to create node from shortcut!`)
            return
        }

        const [centerX, centerY] = overlaySpaceToWorldSpace(eventPosition.x, eventPosition.y)

        const nodePosition = {
            x: centerX - node.dimensions.width / 2,
            y: centerY - node.dimensions.height / 2,
        }

        node.position = nodePosition

        apply((state) => {
            // Add node to document
            addDocumentNode(state, node)

            // Clear menu from interface
            state.registry.contextMenus = {}
            state.registry.tooltips = {}

            // Expire solution
            expireSolution(state)
        })
    }, [shortcutMatch, templates, onSelectLockedTemplate])

    const searchResults = useMemo(() => {
        return [...new Set([...keywordMatches, ...candidates])].slice(0, 4)
    }, [candidates])

    const isAgentQuery = activeSearchQuery?.trimStart().startsWith('>') ?? false
    const agentMessage = isAgentQuery ? activeSearchQuery!.trimStart().slice(1).trim() : (activeSearchQuery ?? '')

    const agentOptions: SearchOption[] = enableAgent && agentMessage.length > 0 ? [
        { type: 'agent-action', action: 'ask' },
        { type: 'agent-action', action: 'edit' },
    ] : []

    const getCurrentOptions = (): SearchOption[] => {
        if (!searchQuery?.length || !activeSearchQuery?.length) {
            // No options
            return []
        }

        if (isAgentQuery) {
            // Agent prompt (starts with '>')
            return agentOptions
        }

        if (shortcutMatch) {
            // Shortcut result
            return [{ type: 'add-shortcut', match: shortcutMatch }]
        }

        if (searchResults.length) {
            // Normal results
            return searchResults.map((template) => ({ type: 'add-node', template }))
        }

        // Nothing else matched, fall back to agent options
        return agentOptions
    }

    const currentOptions = getCurrentOptions()

    const handleAddNode = (template: NodePen.NodeTemplate): void => {
        if (isLocked(template.guid)) {
            apply((state) => {
                state.registry.contextMenus = {}
                state.registry.tooltips = {}
            })

            onSelectLockedTemplate?.(useStore.getState(), { templateId: template.guid })

            return
        }

        const nodeInstance = createInstance(template, preferences)

        const nodeWidth = nodeInstance.dimensions.width
        const nodeHeight = nodeInstance.dimensions.height

        const [centerX, centerY] = overlaySpaceToWorldSpace(eventPosition.x, eventPosition.y)

        const nodePosition = {
            x: centerX - nodeWidth / 2,
            y: centerY - nodeHeight / 2,
        }

        nodeInstance.position = nodePosition

        apply((state) => {
            // Add node to document
            addDocumentNode(state, nodeInstance)

            // Clear menu from interface
            state.registry.contextMenus = {}
            state.registry.tooltips = {}

            // Expire solution
            expireSolution(state)
        })
    }

    const handleSelectOption = useCallback((option: SearchOption) => {
        switch (option.type) {
            case 'add-node': {
                handleAddNode(option.template)
                break
            }
            case 'add-shortcut': {
                handleAddNodeFromShortcut()
                break
            }
            case 'agent-action': {
                const { action } = option

                const bubbleId = newGuid()

                apply((state) => {
                    state.ui.search.action = action === 'ask' ? 'agent-ask' : 'agent-edit'
                    state.ui.search.actionId = bubbleId

                    const [x, y] = overlaySpaceToWorldSpace(eventPosition.x, eventPosition.y)

                    state.registry.agent.bubbles[bubbleId] = {
                        type: action,
                        ref: React.createRef<HTMLDivElement>(),
                        message: agentMessage,
                        position: { x, y }
                    }

                    // Clear menu from interface
                    state.registry.contextMenus = {}
                    state.registry.tooltips = {}

                    state.callbacks.onSubmitSearch?.(current(state))
                })
                break
            }
        }
    }, [handleAddNode, handleAddNodeFromShortcut, agentMessage, eventPosition])

    return (
        <MenuPopover position={eventPosition} label="Add a node" className="np-search np-search-wide" align="center" sideOffset={-INPUT_HEIGHT / 2 - 2}>
            {/* The options are already filtered and in order. */}
            <Command
                query={searchQuery}
                onQueryChange={setSearchQuery}
                filter={false}
                autoHighlight
                onAction={(id) => {
                    const option = currentOptions.find((option) => getOptionId(option) === id)

                    if (option) {
                        handleSelectOption(option)
                    }
                }}
            >
                <CommandInput className="np-search-input" placeholder="Search or ask a question..." aria-label="Search for a component" />
                <CommandList>
                    {currentOptions.map((option) => (
                        <SearchEntry key={getOptionId(option)} option={option} />
                    ))}
                </CommandList>
            </Command>
        </MenuPopover>
    )
}

type SearchEntryProps = {
    option: SearchOption
}

const SearchEntry = ({ option }: SearchEntryProps) => {
    const emptyMessage = useMemo(() => {
        const messages = [
            'Limitless potential!',
            'Could be anything!',
            'How mysterious!',
            'What happens now?'
        ]

        const selectedMessage = messages[Math.floor(Math.random() * messages.length)]

        return selectedMessage
    }, [])

    const getIcon = () => {
        switch (option.type) {
            case 'add-node': {
                const { icon } = option.template
                return <img src={getIconAsImage(option.template)} onError={applyFallbackIcon} />
            }
            case 'add-shortcut': {
                const { type, templateId } = option.match

                const template = useStore.getState().templates[templateId]

                if (!template) {
                    return ''
                }

                return <img src={getIconAsImage(template)} onError={applyFallbackIcon} />
            }
            case 'agent-action': {
                return <AgentIcon />
            }
            default: {
                return null
            }
        }
    }

    const getLabel = () => {
        switch (option.type) {
            case 'add-node': {
                const { name } = option.template
                return name
            }
            case 'add-shortcut': {
                const { type, templateId } = option.match

                const template = useStore.getState().templates[templateId]

                if (!template) {
                    return ''
                }

                return template.name
            }
            case 'agent-action': {
                return option.action === 'ask' ? 'Ask a question...' : 'Ask to make something...'
            }
        }
    }

    const getDetails = () => {
        switch (option.type) {
            case 'add-node': {
                const { category, subcategory } = option.template
                return `${category} - ${subcategory}`
            }
            case 'add-shortcut': {
                const { type, templateId } = option.match

                switch (type) {
                    case 'panel': {
                        const { textContent } = option.match.config
                        const isSmall = textContent?.length ?? 0 < 8

                        return textContent?.length ? `A${isSmall ? ' small' : ''} panel that says: ${textContent}` : `An empty panel. ${emptyMessage}`
                    }
                    case 'number-slider': {
                        const { min, max, precision } = option.match.config

                        return `Value: ${option.match.value} - Domain: ${min} to ${max} - Precision: ${precision}`
                    }
                    case 'point': {
                        const [x, y, z] = option.match.value

                        return `Coordinates: ${x}, ${y}, ${z}`
                    }
                    case 'addition':
                    case 'subtraction':
                    case 'multiplication':
                    case 'division': {
                        const { value } = option.match

                        const messages = {
                            'addition': 'Add',
                            'subtraction': 'Subtract',
                            'multiplication': 'Multiply by',
                            'division': 'Divide by'
                        }

                        if (!value) {
                            return `${messages[type].replace(' by', '')} two numbers`
                        }

                        return `${messages[type]} ${value}`
                    }
                    default: {
                        const template = useStore.getState().templates[templateId]

                        if (!template) {
                            return ''
                        }

                        const { category, subcategory } = template

                        return `${category} - ${subcategory}`
                    }
                }

            }
            case 'agent-action': {
                switch (option.action) {
                    case 'ask': {
                        return 'Agent will give you some tips.'
                    }
                    case 'edit': {
                        return 'Agent will join you in the document.'
                    }
                }
            }
        }
    }

    return (
        <CommandItem className="np-search-option" value={getOptionId(option)}>
            <span className="np-search-icon">{getIcon()}</span>
            <span className="np-search-text">
                <span>{getLabel()}</span>
                <span className="np-search-details">{getDetails()}</span>
            </span>
            {option.type === 'add-node' && option.template.isLocked ? (
                <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={COLORS.DARK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="5" y="11" width="14" height="10" rx="2" vectorEffect="non-scaling-stroke" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" vectorEffect="non-scaling-stroke" />
                </svg>
            ) : null}
        </CommandItem>
    )
}
