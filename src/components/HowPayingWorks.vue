<script setup lang="ts">
import { KeyRound, MousePointerClick, PackageCheck } from '@lucide/vue'

defineProps<{ compact?: boolean }>()

const steps = [
  {
    icon: MousePointerClick,
    title: 'Choose Pay with Obsidian',
    text: "At checkout, the payment form offers Pay with Obsidian. You're taken to Obsidian Pay's own secure page.",
  },
  {
    icon: KeyRound,
    title: 'Confirm with a one-time code',
    text: 'Enter your Obsidian Pay card number and the name on it, then a code from your email or authenticator app.',
  },
  {
    icon: PackageCheck,
    title: 'Back to the store, paid',
    text: 'You come straight back here with your order confirmed. This store never sees your card number.',
  },
]
</script>

<template>
  <ol class="grid gap-6" :class="compact ? '' : 'sm:grid-cols-3'">
    <li v-for="(step, i) in steps" :key="step.title" class="flex gap-4" :class="compact ? '' : 'sm:flex-col'">
      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-obsidian-soft text-obsidian">
        <component :is="step.icon" class="size-5" />
      </span>
      <div>
        <p class="font-medium"><span class="text-muted-foreground">{{ i + 1 }}.</span> {{ step.title }}</p>
        <p class="mt-1 text-sm leading-relaxed text-muted-foreground">{{ step.text }}</p>
      </div>
    </li>
  </ol>
</template>
