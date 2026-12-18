<script setup lang="ts">
import { money } from '@/lib/api'

export interface SummaryLine {
  key: string | number
  name: string
  qty: number
  unitCents: number
  imageUrl: string | null
}

defineProps<{ lines: SummaryLine[]; totalCents: number; currency?: string; refundedCents?: number }>()
</script>

<template>
  <div>
    <ul class="space-y-4">
      <li v-for="line in lines" :key="line.key" class="flex items-center gap-3">
        <div class="relative shrink-0">
          <img v-if="line.imageUrl" :src="line.imageUrl" :alt="line.name" class="size-14 rounded-lg bg-muted object-cover" />
          <div v-else class="size-14 rounded-lg bg-muted" />
          <span
            class="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-foreground text-[11px] font-medium text-background"
          >
            {{ line.qty }}
          </span>
        </div>
        <span class="min-w-0 flex-1 text-sm leading-snug">{{ line.name }}</span>
        <span class="text-sm tabular-nums">{{ money(line.unitCents * line.qty, currency) }}</span>
      </li>
    </ul>
    <dl class="mt-5 space-y-2 border-t pt-4 text-sm">
      <div class="flex justify-between">
        <dt class="text-muted-foreground">Subtotal</dt>
        <dd class="tabular-nums">{{ money(totalCents, currency) }}</dd>
      </div>
      <div class="flex justify-between">
        <dt class="text-muted-foreground">Delivery</dt>
        <dd>Free</dd>
      </div>
      <div class="flex justify-between border-t pt-3 text-base font-semibold">
        <dt>Total</dt>
        <dd class="tabular-nums">{{ money(totalCents, currency) }}</dd>
      </div>
      <div v-if="refundedCents" class="flex justify-between text-positive">
        <dt>Refunded</dt>
        <dd class="tabular-nums">−{{ money(refundedCents, currency) }}</dd>
      </div>
    </dl>
  </div>
</template>
