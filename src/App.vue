<script setup lang="ts">
import { RouterView } from 'vue-router'

import CartDrawer from '@/components/CartDrawer.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import { Toaster as Sonner } from '@/components/ui/sonner'
</script>

<template>
  <div class="flex min-h-svh flex-col">
    <SiteHeader />
    <div class="flex-1">
      <RouterView />
    </div>
    <SiteFooter />
    <CartDrawer />
    <Sonner rich-colors />
  </div>
</template>
