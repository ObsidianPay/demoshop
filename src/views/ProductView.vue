<script setup lang="ts">
import { Minus, Plus, ShoppingCart, Zap } from 'lucide-vue-next'

import { onMounted, ref } from 'vue'

import { useRoute, useRouter } from 'vue-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { api, money, type Product } from '@/lib/api'
import { useCartStore } from '@/stores/cart'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const product = ref<Product | null>(null)
const qty = ref(1)
const error = ref('')

onMounted(async () => {
  try {
    product.value = await api<Product>(`/api/products/${route.params.slug}`)
  } catch (e) {
    error.value = (e as Error).message
  }
})

function buyNow() {
  if (!product.value) return
  cart.add(product.value, qty.value)
  router.push('/checkout')
}
</script>

<template>
  <main class="mx-auto w-full max-w-6xl px-4 py-8">
    <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
    <Skeleton v-else-if="!product" class="aspect-video w-full" />
    <div v-else class="grid gap-8 md:grid-cols-2">
      <div class="relative overflow-hidden rounded-xl bg-muted">
        <img v-if="product.imageUrl" :src="product.imageUrl" :alt="product.name" class="aspect-[4/3] w-full object-cover md:aspect-auto md:h-full" />
        <Badge v-if="product.badge" class="absolute top-3 left-3">{{ product.badge }}</Badge>
      </div>
      <div>
        <p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">{{ product.category }}</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{{ product.name }}</h1>
        <p class="mt-2 text-xl font-semibold">{{ money(product.price_cents, product.currency) }}</p>
        <p class="mt-4 text-muted-foreground">{{ product.description }}</p>
        <p class="mt-3 text-sm" :class="product.stock > 0 ? 'text-muted-foreground' : 'text-destructive'">
          {{ product.stock > 0 ? `${product.stock} in stock` : 'Out of stock' }}
        </p>

        <div class="mt-6 flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1">
            <Button variant="outline" size="icon" :disabled="qty <= 1" @click="qty--"><Minus class="size-4" /></Button>
            <span class="w-8 text-center">{{ qty }}</span>
            <Button variant="outline" size="icon" @click="qty++"><Plus class="size-4" /></Button>
          </div>
          <Button :disabled="product.stock <= 0" @click="cart.add(product, qty); cart.drawerOpen = true">
            <ShoppingCart class="size-4" /> Add to cart
          </Button>
          <Button variant="secondary" :disabled="product.stock <= 0" @click="buyNow">
            <Zap class="size-4" /> Buy now
          </Button>
        </div>
      </div>
    </div>
  </main>
</template>
