<script setup lang="ts">
import { Lock } from '@lucide/vue'

import { RouterLink, RouterView, useRoute } from 'vue-router'

import AnnouncementBar from '@/components/AnnouncementBar.vue'
import CartDrawer from '@/components/CartDrawer.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import { Toaster } from '@/components/ui/sonner'

const route = useRoute()
</script>

<template>
  <div class="flex min-h-svh flex-col">
    <AnnouncementBar />
    <!-- Checkout keeps the page quiet: logo and a padlock, no menus. -->
    <header v-if="route.meta.focused" class="border-b bg-background">
      <div class="container-shop flex h-16 items-center justify-between">
        <RouterLink to="/" class="flex items-center gap-2.5">
          <img src="/shop-mark.svg" alt="" class="size-7" />
          <span class="font-serif text-lg">Meridian Supply Co.</span>
        </RouterLink>
        <span class="flex items-center gap-1.5 text-sm text-muted-foreground"><Lock class="size-4" /> Secure checkout</span>
      </div>
    </header>
    <SiteHeader v-else />
    <div class="flex-1 pb-8">
      <RouterView />
    </div>
    <SiteFooter v-if="!route.meta.focused" />
    <CartDrawer />
    <Toaster position="bottom-right" />
  </div>
</template>
