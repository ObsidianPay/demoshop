<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

defineProps<{ modelValue: number; max?: number; min?: number; size?: 'sm' | 'md' }>()
defineEmits<{ 'update:modelValue': [value: number] }>()
</script>

<template>
  <div
    class="inline-flex items-center rounded-full border bg-card"
    :class="size === 'sm' ? 'h-8' : 'h-10'"
    role="group"
    aria-label="Quantity"
  >
    <button
      type="button"
      class="grid h-full place-items-center rounded-l-full text-muted-foreground hover:text-foreground disabled:opacity-40"
      :class="size === 'sm' ? 'w-8' : 'w-10'"
      :disabled="modelValue <= (min ?? 1)"
      aria-label="Fewer"
      @click="$emit('update:modelValue', modelValue - 1)"
    >
      <Minus class="size-3.5" />
    </button>
    <span class="w-6 text-center text-sm tabular-nums" aria-live="polite">{{ modelValue }}</span>
    <button
      type="button"
      class="grid h-full place-items-center rounded-r-full text-muted-foreground hover:text-foreground disabled:opacity-40"
      :class="size === 'sm' ? 'w-8' : 'w-10'"
      :disabled="modelValue >= (max ?? 10)"
      aria-label="More"
      @click="$emit('update:modelValue', modelValue + 1)"
    >
      <Plus class="size-3.5" />
    </button>
  </div>
</template>
