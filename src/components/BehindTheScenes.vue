<script setup lang="ts">
import { ChevronDown, Code2 } from '@lucide/vue'

import { onMounted, ref, watch } from 'vue'

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { api, type OrderEvent } from '@/lib/api'

const props = defineProps<{ orderNumber: string; refreshKey?: unknown; defaultOpen?: boolean }>()
const events = ref<OrderEvent[]>([])
const open = ref(props.defaultOpen ?? false)

async function load() {
  events.value = (await api<{ events: OrderEvent[] }>(`/api/orders/${props.orderNumber}/events`).catch(() => ({ events: [] }))).events
}
onMounted(load)
watch(() => props.refreshKey, load)

const DOT: Record<string, string> = {
  order: 'bg-foreground',
  payment_created: 'bg-obsidian',
  return: 'bg-amber-500',
  payment_read: 'bg-obsidian',
  webhook: 'bg-sky-600',
  status: 'bg-positive',
  refund: 'bg-positive',
}
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const details = (d: Record<string, unknown>) =>
  Object.entries(d).filter(([k, v]) => k !== 'note' && v !== undefined && v !== null && v !== '')
</script>

<template>
  <Collapsible v-model:open="open" class="rounded-xl border bg-card">
    <CollapsibleTrigger class="flex w-full items-center gap-3 px-5 py-4 text-left">
      <Code2 class="size-5 shrink-0 text-obsidian" />
      <div class="min-w-0 flex-1">
        <p class="font-medium">Behind the scenes</p>
        <p class="text-sm text-muted-foreground">What this store's server did with Obsidian Pay for this order.</p>
      </div>
      <ChevronDown class="size-4 shrink-0 transition-transform" :class="open && 'rotate-180'" />
    </CollapsibleTrigger>
    <CollapsibleContent>
      <ol class="relative mx-5 mb-5 space-y-5 border-l pl-6">
        <li v-for="(e, i) in events" :key="i" class="relative">
          <span class="absolute top-1.5 -left-[29px] size-2.5 rounded-full ring-4 ring-card" :class="DOT[e.kind] || 'bg-muted-foreground'" />
          <p class="text-sm font-medium">{{ e.summary }}</p>
          <p class="text-xs text-muted-foreground">{{ time(e.created_at) }}</p>
          <dl v-if="details(e.detail).length" class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono text-xs">
            <template v-for="[k, v] in details(e.detail)" :key="k">
              <dt class="text-muted-foreground">{{ k }}</dt>
              <dd class="break-all">{{ v }}</dd>
            </template>
          </dl>
          <p v-if="e.detail.note" class="mt-1.5 text-xs text-muted-foreground italic">{{ e.detail.note }}</p>
        </li>
        <li v-if="events.length === 0" class="text-sm text-muted-foreground">Nothing yet.</li>
      </ol>
    </CollapsibleContent>
  </Collapsible>
</template>
