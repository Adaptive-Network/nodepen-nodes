import React from 'react'
import type * as NodePen from '@core/types'
import { getNodeTypeForTemplate } from '@core/utils/templates/getNodeTypeForTemplate'
import GenericNodePort from './GenericNodePort'
import { GenericNodePortChip } from './GenericNodePortChip'
import { getNodePortTemplate } from '@core/utils/ports/getNodePortTemplate'
import { getFallbackPortTemplate } from '@core/utils/templates/getGenericParameterDefinition'

type GenericNodePortsProps = {
    node: NodePen.DocumentNode
    template: NodePen.NodeTemplate
}

export const GenericNodePorts = ({ node, template }: GenericNodePortsProps) => {
    const { instanceId: id, inputs, outputs } = node

    const nodeType = getNodeTypeForTemplate(template)

    return (
        <>
            {Object.entries(inputs).map(([inputPortInstanceId, order], i) => (
                <React.Fragment key={`generic-node-input-port-${inputPortInstanceId}`}>
                    <GenericNodePort
                        nodeInstanceId={id}
                        portInstanceId={inputPortInstanceId}
                        template={getNodePortTemplate(node, template, inputPortInstanceId, 'input') ?? getFallbackPortTemplate(template, 'input', order)}
                        nodeType={nodeType}
                    />
                    <GenericNodePortChip
                        nodeInstanceId={id}
                        portInstanceId={inputPortInstanceId}
                        portDirection='input'
                        portOperation='add'
                    />
                    <GenericNodePortChip
                        nodeInstanceId={id}
                        portInstanceId={inputPortInstanceId}
                        portDirection='input'
                        portOperation='remove'
                    />
                    {i === Object.keys(inputs).length - 1 ? (
                        <GenericNodePortChip
                            nodeInstanceId={id}
                            portInstanceId={inputPortInstanceId}
                            portDirection='input'
                            portOperation='add'
                            isLast
                        />
                    ) : null}
                </React.Fragment>
            ))}
            {Object.entries(outputs).map(([outputPortInstanceId], i) => (
                <React.Fragment key={`generic-node-output-port-${outputPortInstanceId}`}>
                    <GenericNodePort
                        nodeInstanceId={id}
                        portInstanceId={outputPortInstanceId}
                        template={getNodePortTemplate(node, template, outputPortInstanceId, 'output') ?? getFallbackPortTemplate(template, 'output', i)}
                        nodeType={nodeType}
                    />
                    <GenericNodePortChip
                        nodeInstanceId={id}
                        portInstanceId={outputPortInstanceId}
                        portDirection='output'
                        portOperation='add'
                    />
                    <GenericNodePortChip
                        nodeInstanceId={id}
                        portInstanceId={outputPortInstanceId}
                        portDirection='output'
                        portOperation='remove'
                    />
                    {i === Object.keys(outputs).length - 1 ? (
                        <GenericNodePortChip
                            nodeInstanceId={id}
                            portInstanceId={outputPortInstanceId}
                            portDirection='output'
                            portOperation='add'
                            isLast
                        />
                    ) : null}
                </React.Fragment>
            ))}
        </>
    )
}
