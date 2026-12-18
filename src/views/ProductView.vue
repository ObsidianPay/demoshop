<script setup lang="ts">
import { Check, RotateCcw, ShieldCheck, Truck } from '@lucide/vue'

import { ref, watch } from 'vue'

import { RouterLink, useRoute, useRouter } from 'vue-router'

import { toast } from 'vue-sonner'

import HowPayingWorks from '@/components/HowPayingWorks.vue'
import ObsidianMark from '@/components/ObsidianMark.vue'
import ProductCard from '@/components/ProductCard.vue'
import QtyStepper from '@/components/QtyStepper.vue'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { api, ApiError, money, type Product } from '@/lib/api'
import { MAX_QTY, useCartStore } from '@/stores/cart'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const product = ref<Product | null>(null)
const notFound = ref(false)
const qty = ref(1)

watch(
  () => route.params.slug,
  async (slug) => {
    product.value = null
    notFound.value = false
    qty.value = 1
    try {
      product.value = await api<Product>(`/api/products/${slug}`)
      document.title = `${product.value.name} · Meridian Supply Co.`
    } catch (e) {
      notFound.value = e instanceof ApiError && e.status === 404
    }
  },
  { immediate: true },
)

function add() {
  if (!product.value) return
  cart.add(product.value, qty.value)
  toast.success(`${product.value.name} added to your cart`, {
    action: { label: 'View cart', onClick: () => (cart.drawerOpen = true) },
  })
}
function buyNow() {
  if (!product.value) return
  cart.add(product.value, qty.value)
  router.push('/checkout')
}
</script>

<template>
  <main class="container-shop pt-8">
    <div v-if="notFound" class="py-24 text-center">
      <p class="font-serif text-3xl">We couldn't find that product</p>
      <Button class="mt-6" as-child><RouterLink to="/shop">Browse the shop</RouterLink></Button>
    </div>

    <div v-else-if="!product" class="grid gap-10 md:grid-cols-2">
      <Skeleton class="aspect-square w-full rounded-2xl" />
      <div class="space-y-4"><Skeleton class="h-10 w-3/4" /><Skeleton class="h-6 w-1/4" /><Skeleton class="h-24 w-full" /></div>
    </div>

    <template v-else>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink as-child><RouterLink to="/shop">Shop</RouterLink></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink as-child>
              <RouterLink :to="`/shop?category=${encodeURIComponent(product.category)}`">{{ product.category }}</RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{{ product.name }}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div class="mt-6 grid gap-10 md:grid-cols-2 lg:gap-16">
        <div class="relative aspect-square overflow-hidden rounded-2xl bg-muted md:sticky md:top-24 md:self-start">
          <img v-if="product.imageUrl" :src="product.imageUrl" :alt="product.name" class="size-full object-cover" />
          <span v-if="product.badge" class="absolute top-4 left-4 rounded-full bg-background/90 px-3 py-1 text-xs font-medium">
            {{ product.badge }}
          </span>
        </div>

        <div>
          <p class="eyebrow">{{ product.category }}</p>
          <h1 class="mt-2 text-4xl leading-tight">{{ product.name }}</h1>
          <p class="mt-3 text-2xl">{{ money(product.price_cents, product.currency) }}</p>
          <p class="mt-6 leading-relaxed text-muted-foreground">{{ product.description }}</p>

          <ul v-if="product.highlights?.length" class="mt-6 grid gap-2 sm:grid-cols-2">
            <li v-for="h in product.highlights" :key="h" class="flex items-start gap-2 text-sm">
              <Check class="mt-0.5 size-4 shrink-0 text-primary" /> {{ h }}
            </li>
          </ul>

          <p class="mt-8 text-sm" :class="product.stock > 0 ? 'text-positive' : 'text-destructive'">
            <template v-if="product.stock > 10">In stock, ready to send</template>
            <template v-else-if="product.stock > 0">Only {{ product.stock }} left</template>
            <template v-else>Sold out</template>
          </p>

          <div class="mt-4 flex flex-wrap items-center gap-3">
            <QtyStepper v-model="qty" :max="Math.min(MAX_QTY, product.stock || 1)" />
            <Button size="lg" class="flex-1" :disabled="product.stock <= 0" @click="add">Add to cart</Button>
          </div>
          <Button
            size="lg"
            variant="outline"
            class="mt-3 w-full gap-2 border-obsidian/40 bg-transparent hover:bg-obsidian-soft"
            :disabled="product.stock <= 0"
            @click="buyNow"
          >
            Buy now with <ObsidianMark class="size-4" /> <span class="font-semibold">Obsidian</span>
          </Button>

          <Accordion type="multiple" class="mt-10 border-t" :default-value="['delivery']">
            <AccordionItem value="delivery">
              <AccordionTrigger class="text-base">Delivery and returns</AccordionTrigger>
              <AccordionContent class="space-y-3 text-muted-foreground">
                <p class="flex gap-2"><Truck class="size-4 shrink-0" /> Free delivery anywhere in Belize, in 2 to 4 working days.</p>
                <p class="flex gap-2"><RotateCcw class="size-4 shrink-0" /> Changed your mind? Send it back within 30 days and we refund your payment.</p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="paying">
              <AccordionTrigger class="text-base">Paying with Obsidian Pay</AccordionTrigger>
              <AccordionContent>
                <HowPayingWorks compact />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="safe">
              <AccordionTrigger class="text-base">Is my card safe?</AccordionTrigger>
              <AccordionContent class="flex gap-2 text-muted-foreground">
                <ShieldCheck class="size-4 shrink-0" />
                You enter your card on Obsidian Pay's page, not ours, and confirm with a one-time code. This store
                only learns whether the payment went through.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <section v-if="product.related?.length" class="mt-24">
        <h2 class="text-3xl">You might also like</h2>
        <div class="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          <ProductCard v-for="p in product.related" :key="p.id" :product="p" />
        </div>
      </section>
    </template>
  </main>
</template>
