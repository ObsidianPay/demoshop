<script setup lang="ts">
import { Trash2, Truck } from '@lucide/vue'

import { RouterLink } from 'vue-router'

import ObsidianMark from '@/components/ObsidianMark.vue'
import QtyStepper from '@/components/QtyStepper.vue'
import { Button } from '@/components/ui/button'
import { money } from '@/lib/api'
import { MAX_QTY, useCartStore } from '@/stores/cart'

const cart = useCartStore()
</script>

<template>
  <main class="container-shop pt-10">
    <h1 class="text-4xl">Your cart</h1>

    <div v-if="cart.items.length === 0" class="py-20 text-center">
      <p class="font-serif text-2xl">Your cart is empty</p>
      <p class="mt-2 text-sm text-muted-foreground">Find something you like, then come back here to check out.</p>
      <Button class="mt-6" as-child><RouterLink to="/shop">Browse the shop</RouterLink></Button>
    </div>

    <div v-else class="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_380px]">
      <ul class="divide-y border-y">
        <li v-for="item in cart.items" :key="item.productId" class="flex gap-5 py-6">
          <RouterLink :to="`/products/${item.slug}`" class="shrink-0">
            <img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.name" class="size-24 rounded-xl bg-muted object-cover sm:size-28" />
          </RouterLink>
          <div class="flex min-w-0 flex-1 flex-col">
            <div class="flex flex-wrap justify-between gap-x-4">
              <RouterLink :to="`/products/${item.slug}`" class="font-medium hover:underline">{{ item.name }}</RouterLink>
              <span class="tabular-nums">{{ money(item.priceCents * item.qty, item.currency) }}</span>
            </div>
            <p class="text-sm text-muted-foreground">{{ item.category }} · {{ money(item.priceCents, item.currency) }} each</p>
            <div class="mt-auto flex items-center gap-3 pt-3">
              <QtyStepper size="sm" :max="MAX_QTY" :model-value="item.qty" @update:model-value="cart.setQty(item.productId, $event)" />
              <Button variant="ghost" size="sm" class="text-muted-foreground" @click="cart.setQty(item.productId, 0)">
                <Trash2 class="size-4" /> Remove
              </Button>
            </div>
          </div>
        </li>
      </ul>

      <aside class="rounded-2xl border bg-card p-6 lg:sticky lg:top-24">
        <h2 class="text-xl">Order summary</h2>
        <dl class="mt-5 space-y-2 text-sm">
          <div class="flex justify-between"><dt class="text-muted-foreground">Subtotal</dt><dd>{{ money(cart.subtotalCents) }}</dd></div>
          <div class="flex justify-between"><dt class="text-muted-foreground">Delivery</dt><dd>Free</dd></div>
          <div class="flex justify-between border-t pt-3 text-base font-semibold"><dt>Total</dt><dd>{{ money(cart.subtotalCents) }}</dd></div>
        </dl>
        <Button size="lg" class="mt-6 w-full" as-child><RouterLink to="/checkout">Check out</RouterLink></Button>
        <p class="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          Pay with <ObsidianMark class="size-3.5" /> Obsidian Pay
        </p>
        <p class="mt-4 flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground">
          <Truck class="size-4 shrink-0" /> Free delivery anywhere in Belize, in 2 to 4 working days.
        </p>
      </aside>
    </div>
  </main>
</template>
