<script setup lang="ts">
import { Menu, ShoppingCart } from 'lucide-vue-next'

import { RouterLink } from 'vue-router'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useCartStore } from '@/stores/cart'

const cart = useCartStore()
const links = [
  { to: '/', label: 'Shop' },
  { to: '/cart', label: 'Cart' },
  { to: '/checkout', label: 'Checkout' },
]
</script>

<template>
  <header class="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
      <RouterLink to="/" class="flex min-w-0 items-center gap-2.5">
        <img src="/shop-mark.svg" alt="Meridian Supply Co." class="size-8 shrink-0" />
        <span class="truncate text-lg font-light tracking-tight">Meridian Supply Co.</span>
      </RouterLink>

      <nav class="ml-auto hidden items-center gap-1 md:flex">
        <Button v-for="link in links" :key="link.to" variant="ghost" as-child>
          <RouterLink :to="link.to">{{ link.label }}</RouterLink>
        </Button>
      </nav>

      <Button variant="ghost" size="icon" class="relative ml-auto shrink-0 md:ml-2" @click="cart.drawerOpen = true">
        <ShoppingCart class="size-5" />
        <span
          v-if="cart.count > 0"
          class="absolute -top-0.5 -right-0.5 grid min-size-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground"
        >
          {{ cart.count }}
        </span>
        <span class="sr-only">Open cart</span>
      </Button>

      <Sheet>
        <SheetTrigger as-child>
          <Button variant="ghost" size="icon" class="shrink-0 md:hidden">
            <Menu class="size-5" /><span class="sr-only">Open menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="right" class="w-[85vw] max-w-xs">
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription>Desk gear, properly built</SheetDescription>
          </SheetHeader>
          <nav class="flex flex-col gap-1 px-4">
            <Button v-for="link in links" :key="link.to" variant="ghost" class="justify-start" as-child>
              <RouterLink :to="link.to">{{ link.label }}</RouterLink>
            </Button>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  </header>
</template>
