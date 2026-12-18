<script setup lang="ts">
import { ShoppingBag, Trash2, Truck } from '@lucide/vue'

import { useRouter } from 'vue-router'

import QtyStepper from '@/components/QtyStepper.vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { money } from '@/lib/api'
import { MAX_QTY, useCartStore } from '@/stores/cart'

const cart = useCartStore()
const router = useRouter()

function go(path: string) {
  cart.drawerOpen = false
  router.push(path)
}
</script>

<template>
  <Sheet v-model:open="cart.drawerOpen">
    <SheetContent side="right" class="flex w-full flex-col gap-0 sm:max-w-md">
      <SheetHeader class="border-b">
        <SheetTitle class="font-serif text-xl">Your cart</SheetTitle>
        <SheetDescription>{{ cart.count }} {{ cart.count === 1 ? 'item' : 'items' }}</SheetDescription>
      </SheetHeader>

      <div v-if="cart.items.length === 0" class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <ShoppingBag class="size-10 text-muted-foreground" />
        <p class="font-medium">Your cart is empty</p>
        <p class="text-sm text-muted-foreground">Have a look around: the sticker pack is a cheap way to try paying.</p>
        <Button class="mt-2" @click="go('/shop')">Browse the shop</Button>
      </div>

      <ul v-else class="flex-1 divide-y overflow-y-auto px-4">
        <li v-for="item in cart.items" :key="item.productId" class="flex gap-4 py-4">
          <img
            v-if="item.imageUrl"
            :src="item.imageUrl"
            :alt="item.name"
            class="size-20 shrink-0 rounded-lg bg-muted object-cover"
          />
          <div class="flex min-w-0 flex-1 flex-col">
            <div class="flex justify-between gap-3">
              <button class="truncate text-left font-medium hover:underline" @click="go(`/products/${item.slug}`)">
                {{ item.name }}
              </button>
              <span class="shrink-0 text-sm">{{ money(item.priceCents * item.qty, item.currency) }}</span>
            </div>
            <p class="text-xs text-muted-foreground">{{ item.category }}</p>
            <div class="mt-auto flex items-center justify-between pt-2">
              <QtyStepper
                size="sm"
                :max="MAX_QTY"
                :model-value="item.qty"
                @update:model-value="cart.setQty(item.productId, $event)"
              />
              <Button
                variant="ghost"
                size="icon"
                class="size-8 text-muted-foreground"
                :aria-label="`Remove ${item.name}`"
                @click="cart.setQty(item.productId, 0)"
              >
                <Trash2 class="size-4" />
              </Button>
            </div>
          </div>
        </li>
      </ul>

      <SheetFooter v-if="cart.items.length > 0" class="gap-3 border-t">
        <p class="flex items-center gap-2 text-xs text-muted-foreground">
          <Truck class="size-4" /> Free delivery anywhere in Belize
        </p>
        <div class="flex items-center justify-between">
          <span>Subtotal</span>
          <span class="font-semibold">{{ money(cart.subtotalCents) }}</span>
        </div>
        <Button size="lg" class="w-full" @click="go('/checkout')">Check out</Button>
        <Button variant="ghost" class="w-full" @click="go('/cart')">View cart</Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
