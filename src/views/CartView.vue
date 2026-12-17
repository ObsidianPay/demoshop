<script setup lang="ts">
import { Minus, Plus, Trash2 } from 'lucide-vue-next'

import { RouterLink } from 'vue-router'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { money } from '@/lib/api'
import { useCartStore } from '@/stores/cart'

const cart = useCartStore()
</script>

<template>
  <main class="mx-auto w-full max-w-4xl px-4 py-8">
    <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Your cart</h1>

    <div v-if="cart.items.length === 0" class="mt-8 text-center">
      <p class="text-muted-foreground">Your cart is empty.</p>
      <Button class="mt-4" as-child><RouterLink to="/">Browse products</RouterLink></Button>
    </div>

    <template v-else>
      <ul class="mt-6 space-y-3">
        <li v-for="item in cart.items" :key="item.productId">
          <Card>
            <CardContent class="flex items-center gap-3 px-4 py-3">
              <img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.name" class="size-16 shrink-0 rounded-lg object-cover" />
              <div v-else class="size-16 shrink-0 rounded-lg bg-muted" />
              <div class="min-w-0 flex-1">
                <RouterLink :to="`/products/${item.slug}`" class="block truncate font-medium hover:underline">{{ item.name }}</RouterLink>
                <p class="text-sm text-muted-foreground">{{ money(item.priceCents, item.currency) }} each</p>
                <div class="mt-1 flex items-center gap-1">
                  <Button variant="outline" size="icon" class="size-7" @click="cart.setQty(item.productId, item.qty - 1)"><Minus class="size-3.5" /></Button>
                  <span class="w-7 text-center text-sm">{{ item.qty }}</span>
                  <Button variant="outline" size="icon" class="size-7" @click="cart.setQty(item.productId, item.qty + 1)"><Plus class="size-3.5" /></Button>
                </div>
              </div>
              <div class="text-right">
                <p class="font-semibold">{{ money(item.priceCents * item.qty, item.currency) }}</p>
                <Button variant="ghost" size="icon" class="text-destructive" @click="cart.setQty(item.productId, 0)">
                  <Trash2 class="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </li>
      </ul>

      <div class="mt-6 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <p class="text-lg">
          <span class="text-muted-foreground">Subtotal:</span>
          <span class="ml-2 font-bold">{{ money(cart.subtotalCents) }}</span>
        </p>
        <div class="flex gap-2">
          <Button variant="outline" class="flex-1 sm:flex-none" @click="cart.clear()">Clear cart</Button>
          <Button class="flex-1 sm:flex-none" as-child><RouterLink to="/checkout">Checkout</RouterLink></Button>
        </div>
      </div>
    </template>
  </main>
</template>
