<script setup lang="ts">
import { MenuItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger } from '@ui-sdk/vue/menu'
import { useNodePenUi } from '../../composables/useNodePenUi'
import { FLAG_ICONS, ICONS } from '../../lib/icons'
import type { MenuEntry } from '../../lib/menuEntries'

defineProps<{ entries: MenuEntry[] }>()

const ui = useNodePenUi('menu')
</script>

<template>
    <template v-for="(entry, i) in entries" :key="i">
        <div v-if="entry.type === 'header'" :class="ui('header')">
            <span :class="ui('icon')">
                <NodePenTemplateIcon v-if="entry.template" :template="entry.template" />
                <svg v-else width="20" height="20"><NodePenPortIcon :type="entry.portType ?? 'data'" :x="0" :y="0" /></svg>
            </span>
            <span :class="ui('label')">{{ entry.label }}</span>
        </div>
        <MenuSeparator v-else-if="entry.type === 'divider'" :class="ui('divider')" />
        <MenuSub v-else-if="entry.type === 'submenu'">
            <MenuSubTrigger :class="ui('item')">
                <span :class="ui('icon')"><NodePenIcon :path="ICONS[entry.icon]" /></span>
                <span :class="ui('label')">{{ entry.label }}</span>
            </MenuSubTrigger>
            <MenuSubContent :class="ui()" :side-offset="9">
                <NodePenMenuEntries v-if="entry.entries.length > 0" :entries="entry.entries" />
                <MenuItem v-else :class="ui('item')" disabled>
                    <span :class="ui('label')">{{ entry.emptyLabel }}</span>
                </MenuItem>
            </MenuSubContent>
        </MenuSub>
        <MenuItem
            v-else
            :class="ui('item')"
            :data-checked="entry.isChecked || undefined"
            @select="entry.onSelect()"
        >
            <span :class="ui('icon')">
                <NodePenIcon v-if="entry.icon || entry.isChecked" :path="ICONS[entry.icon ?? 'check']" />
                <span v-else-if="entry.flag" :class="ui('flag')"><NodePenIcon :path="FLAG_ICONS[entry.flag]" :size="14" /></span>
                <svg v-else-if="entry.portType" width="20" height="20"><NodePenPortIcon :type="entry.portType" :x="0" :y="0" /></svg>
            </span>
            <span :class="ui('label')">{{ entry.label }}</span>
        </MenuItem>
    </template>
</template>
