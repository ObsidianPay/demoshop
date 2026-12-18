<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { RouterLink } from 'vue-router'

import ObsidianMark from '@/components/ObsidianMark.vue'
import { getConfig, type PublicConfig } from '@/lib/api'

const config = ref<PublicConfig | null>(null)
onMounted(async () => (config.value = await getConfig().catch(() => null)))
</script>

<template>
  <footer class="mt-24 border-t bg-[#1f1b16] text-[#d8d0c2]">
    <div class="container-shop grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
      <div class="sm:col-span-2 lg:col-span-1">
        <p class="flex items-center gap-2.5 text-white">
          <img src="/shop-mark-white.svg" alt="" class="size-7" />
          <span class="font-serif text-lg">Meridian Supply Co.</span>
        </p>
        <p class="mt-4 max-w-xs text-sm leading-relaxed">
          Desk gear that's built properly, from Belize City. A demonstration store: no orders are shipped.
        </p>
      </div>
      <div>
        <p class="text-sm font-medium text-white">Shop</p>
        <ul class="mt-4 space-y-2.5 text-sm">
          <li><RouterLink class="hover:text-white" to="/shop">All products</RouterLink></li>
          <li><RouterLink class="hover:text-white" to="/shop?category=Keyboards">Keyboards</RouterLink></li>
          <li><RouterLink class="hover:text-white" to="/shop?category=Extras">Gift cards and extras</RouterLink></li>
          <li><RouterLink class="hover:text-white" to="/cart">Your cart</RouterLink></li>
        </ul>
      </div>
      <div>
        <p class="text-sm font-medium text-white">Help</p>
        <ul class="mt-4 space-y-2.5 text-sm">
          <li>Free delivery anywhere in Belize</li>
          <li>30-day returns</li>
          <li><RouterLink class="hover:text-white" to="/about">How paying works here</RouterLink></li>
        </ul>
      </div>
      <div>
        <p class="text-sm font-medium text-white">For developers</p>
        <ul class="mt-4 space-y-2.5 text-sm">
          <li><a class="hover:text-white" :href="config?.sourceUrl" target="_blank" rel="noopener">This store's source code</a></li>
          <li><a class="hover:text-white" :href="config?.docsUrl" target="_blank" rel="noopener">Obsidian Pay integration guide</a></li>
          <li><RouterLink class="hover:text-white" to="/about#behind-the-scenes">What happens behind the scenes</RouterLink></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-white/10">
      <div class="container-shop flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-[#a39a8b]">
        <span>© {{ new Date().getFullYear() }} Meridian Supply Co. (a fictional store)</span>
        <span class="flex items-center gap-1.5">Payments by <ObsidianMark class="size-3.5" /> <span class="text-white">Obsidian Pay</span></span>
      </div>
    </div>
  </footer>
</template>
