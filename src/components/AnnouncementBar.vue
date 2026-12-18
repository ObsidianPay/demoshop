<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { RouterLink } from 'vue-router'

import ObsidianMark from '@/components/ObsidianMark.vue'
import { getConfig } from '@/lib/api'

const testMode = ref(false)
onMounted(async () => (testMode.value = (await getConfig().catch(() => null))?.testMode ?? false))
</script>

<template>
  <div class="bg-obsidian-ink text-xs text-white/85">
    <div class="container-shop flex min-h-9 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 py-1.5 text-center">
      <ObsidianMark class="size-3.5 shrink-0" />
      <span v-if="testMode">
        A demo store on <strong class="font-semibold text-white">Obsidian Pay's sandbox</strong>: no money moves. At
        checkout, any card number and the code <strong class="font-mono text-white">123456</strong> pay.
      </span>
      <span v-else>
        A demo store for <strong class="font-semibold text-white">Obsidian Pay</strong>. Nothing ships, but payments
        are real: try it with a small amount.
      </span>
      <RouterLink to="/about" class="font-medium text-white underline underline-offset-2 hover:no-underline">
        How this store works
      </RouterLink>
    </div>
  </div>
</template>
