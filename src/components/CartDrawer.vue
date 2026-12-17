<script setup lang="ts">
import { Minus, Plus, Trash2 } from 'lucide-vue-next'

import { useRouter } from 'vue-router'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { money } from '@/lib/api'
import { useCartStore } from '@/stores/cart'

const cart = useCartStore()
const router = useRouter()
</script>

<template>
  <Sheet v-model:open="cart.drawerOpen">
    <SheetContent side="right" class="flex w-full max-w-sm flex-col">
      <SheetHeader>
        <SheetTitle>Your cart</SheetTitle>
        <SheetDescription>{{ cart.count }} item(s) · taxes calculated at checkout in the payment provider</SheetDescription>
      </SheetHeader>

      <div v-if="cart.items.length === 0" class="flex flex-1 items-center justify-center px-4 text-center text-sm text-muted-foreground">
        Your cart is empty.
      </div>

      <ul v-else class="flex-1 space-y-4 overflow-y-auto px-4">
        <li v-for="item in cart.items" :key="item.productId" class="flex gap-3">
          <img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.name" class="size-16 shrink-0 rounded-lg object-cover" />
          <div v-else class="size-16 shrink-0 rounded-lg bg-muted" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium">{{ item.name }}</p>
            <p class="text-sm text-muted-foreground">{{ money(item.priceCents, item.currency) }}</p>
            <div class="mt-1 flex items-center gap-1">
              <Button variant="outline" size="icon" class="size-7" @click="cart.setQty(item.productId, item.qty - 1)">
                <Minus class="size-3.5" />
              </Button>
              <span class="w-7 text-center text-sm">{{ item.qty }}</span>
              <Button variant="outline" size="icon" class="size-7" @click="cart.setQty(item.productId, item.qty + 1)">
                <Plus class="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon" class="ml-auto size-7 text-destructive" @click="cart.setQty(item.productId, 0)">
                <Trash2 class="size-4" />
              </Button>
            </div>
          </div>
          <p class="text-sm font-medium">{{ money(item.priceCents * item.qty, item.currency) }}</p>
        </li>
      </ul>

      <SheetFooter v-if="cart.items.length > 0" class="gap-2">
        <div class="flex w-full items-center justify-between text-sm">
          <span class="text-muted-foreground">Subtotal</span>
          <span class="font-semibold">{{ money(cart.subtotalCents) }}</span>
        </div>
        <Button class="w-full" @click="cart.drawerOpen = false; router.push('/checkout')">Checkout</Button>
        <Button variant="outline" class="w-full" @click="cart.drawerOpen = false; router.push('/cart')">View cart</Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
