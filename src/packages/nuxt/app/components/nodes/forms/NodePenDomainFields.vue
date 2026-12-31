<script setup lang="ts">
import { useNodePenUi } from '../../../composables/useNodePenUi'
import { parseDomain, toText } from '../../../lib/domain'
import type { Domain, DomainText } from '../../../lib/domain'

/** The lowest and highest value of a range, side by side. */
const model = defineModel<DomainText>({ required: true })

const props = defineProps<{ label: string; fallback: Domain }>()

const tidy = (): void => {
    model.value = toText(parseDomain(model.value, props.fallback))
}

const ui = useNodePenUi('dialog')
</script>

<template>
    <div :class="ui('row')">
        <span :class="ui('label')">{{ label }}</span>
        <span :class="ui('range')">
            <NodePenField
                :model-value="model.min"
                :aria-label="`${label} from`"
                @update:model-value="model = { ...model, min: $event }"
                @blur="tidy"
            />
            <span :class="ui('label')">to</span>
            <NodePenField
                :model-value="model.max"
                :aria-label="`${label} to`"
                @update:model-value="model = { ...model, max: $event }"
                @blur="tidy"
            />
        </span>
    </div>
</template>
