<script setup lang="ts">
import { Plus } from '@lucide/vue'

import { RouterLink } from 'vue-router'

import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import { money, type Product } from '@/lib/api'
import { useCartStore } from '@/stores/cart'

const props = defineProps<{ product: Product }>()
const cart = useCartStore()

function add() {
  cart.add(props.product)
  toast.success(`${props.product.name} added to your cart`, {
    action: { label: 'View cart', onClick: () => (cart.drawerOpen = true) },
  })
}
</script>

<template>
  <article class="group flex flex-col">
    <RouterLink
      :to="`/products/${product.slug}`"
      class="relative block aspect-[4/5] overflow-hidden rounded-xl bg-muted"
    >
      <img
        v-if="product.imageUrl"
        :src="product.imageUrl"
        :alt="product.name"
        class="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        loading="lazy"
      />
      <span
        v-if="product.badge"
        class="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium backdrop-blur"
      >
        {{ product.badge }}
      </span>
      <span
        v-if="product.stock <= 0"
        class="absolute inset-x-3 bottom-3 rounded-md bg-background/90 py-1.5 text-center text-xs font-medium"
      >
        Sold out
      </span>
    </RouterLink>
    <div class="mt-3 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs text-muted-foreground">{{ product.category }}</p>
        <RouterLink :to="`/products/${product.slug}`" class="mt-0.5 block font-medium leading-snug hover:underline">
          {{ product.name }}
        </RouterLink>
        <p class="mt-1 text-sm">{{ money(product.price_cents, product.currency) }}</p>
      </div>
      <Button
        size="icon"
        variant="outline"
        class="shrink-0 rounded-full"
        :disabled="product.stock <= 0"
        :aria-label="`Add ${product.name} to cart`"
        @click="add"
      >
        <Plus class="size-4" />
      </Button>
    </div>
  </article>
</template>
