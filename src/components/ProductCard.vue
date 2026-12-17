<script setup lang="ts">
import { ImageOff, ShoppingCart } from 'lucide-vue-next'

import { RouterLink } from 'vue-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { money, type Product } from '@/lib/api'
import { useCartStore } from '@/stores/cart'

defineProps<{ product: Product }>()
const cart = useCartStore()
</script>

<template>
  <Card class="flex flex-col overflow-hidden py-0">
    <RouterLink :to="`/products/${product.slug}`" class="relative block aspect-[4/3] bg-muted">
      <img v-if="product.imageUrl" :src="product.imageUrl" :alt="product.name" class="size-full object-cover" loading="lazy" />
      <span v-else class="grid size-full place-items-center text-muted-foreground"><ImageOff class="size-8" /></span>
      <Badge v-if="product.badge" class="absolute top-2 left-2">{{ product.badge }}</Badge>
    </RouterLink>
    <CardHeader class="pb-1">
      <RouterLink :to="`/products/${product.slug}`" class="line-clamp-1 font-semibold hover:underline">
        {{ product.name }}
      </RouterLink>
      <p class="text-xs tracking-wide text-muted-foreground uppercase">{{ product.category }}</p>
    </CardHeader>
    <CardContent class="flex-1 pb-2">
      <p class="line-clamp-2 text-sm text-muted-foreground">{{ product.description }}</p>
    </CardContent>
    <CardFooter class="items-center justify-between gap-2 pb-4">
      <span class="font-semibold">{{ money(product.price_cents, product.currency) }}</span>
      <Button size="sm" :disabled="product.stock <= 0" @click="cart.add(product)">
        <ShoppingCart class="size-4" /> Add
      </Button>
    </CardFooter>
  </Card>
</template>
