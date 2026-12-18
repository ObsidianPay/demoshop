<script setup lang="ts">
import { Menu, ShoppingBag } from '@lucide/vue'

import { RouterLink } from 'vue-router'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useCartStore } from '@/stores/cart'

const cart = useCartStore()
const links = [
  { to: '/shop', label: 'Shop all' },
  { to: '/shop?category=Keyboards', label: 'Keyboards' },
  { to: '/shop?category=Audio', label: 'Audio' },
  { to: '/shop?category=Desk', label: 'Desk' },
  { to: '/about', label: 'About this demo' },
]
</script>

<template>
  <header class="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
    <div class="container-shop flex h-16 items-center gap-6">
      <RouterLink to="/" class="flex shrink-0 items-center gap-2.5" aria-label="Meridian Supply Co. home">
        <img src="/shop-mark.svg" alt="" class="size-7" />
        <span class="font-serif text-lg tracking-tight">Meridian Supply Co.</span>
      </RouterLink>

      <nav class="hidden items-center gap-5 text-sm text-muted-foreground lg:flex">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="transition-colors hover:text-foreground"
          exact-active-class="text-foreground"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="ml-auto flex items-center gap-1">
        <Button variant="ghost" class="relative gap-2" @click="cart.drawerOpen = true">
          <ShoppingBag class="size-5" />
          <span class="hidden sm:inline">Cart</span>
          <span
            v-if="cart.count > 0"
            class="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground"
          >
            {{ cart.count }}
          </span>
          <span class="sr-only">Open cart</span>
        </Button>

        <Sheet>
          <SheetTrigger as-child>
            <Button variant="ghost" size="icon" class="lg:hidden">
              <Menu class="size-5" /><span class="sr-only">Open menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" class="w-[85vw] max-w-xs">
            <SheetHeader>
              <SheetTitle class="font-serif">Meridian Supply Co.</SheetTitle>
              <SheetDescription>Desk gear, built properly.</SheetDescription>
            </SheetHeader>
            <nav class="flex flex-col px-4">
              <RouterLink
                v-for="link in links"
                :key="link.to"
                :to="link.to"
                class="border-b py-3 text-base last:border-0"
              >
                {{ link.label }}
              </RouterLink>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  </header>
</template>
