<script setup lang="ts">
import { RotateCcw, Search, ShieldCheck, Truck } from 'lucide-vue-next'

import { computed, onMounted, ref } from 'vue'

import ProductCard from '@/components/ProductCard.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { api, type Product } from '@/lib/api'

const products = ref<Product[]>([])
const categories = ref<string[]>([])
const loading = ref(true)
const error = ref('')
const category = ref('All')
const query = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams()
    if (category.value !== 'All') params.set('category', category.value)
    if (query.value) params.set('q', query.value)
    const res = await api<{ products: Product[]; categories: string[] }>(`/api/products?${params}`)
    products.value = res.products
    categories.value = res.categories
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

const allCategories = computed(() => ['All', ...categories.value])

onMounted(load)
</script>

<template>
  <main class="w-full">
    <!-- Hero — marketing register: full-bleed violet, faceted-stone device -->
    <section class="relative overflow-hidden bg-[linear-gradient(152deg,#7e1dfb,#5b13c0)] text-white">
      <img src="/shop-mark-white.svg" alt="" aria-hidden="true" class="pointer-events-none absolute -top-20 -right-16 w-96 opacity-30 sm:w-[30rem]" />
      <img src="/shop-mark-white.svg" alt="" aria-hidden="true" class="pointer-events-none absolute -bottom-32 -left-20 w-72 opacity-20" />
      <div class="relative mx-auto max-w-6xl px-4 py-14 text-center sm:py-20">
        <p class="font-mono text-[11px] tracking-[0.3em] text-white/75 uppercase">The desk collection</p>
        <h1 class="brand-display mx-auto mt-4 max-w-2xl text-4xl leading-[1.05] font-semibold text-balance sm:text-[44px]">
          Gear that earns its place on your desk.
        </h1>
        <p class="mx-auto mt-4 max-w-xl text-base text-white/85 sm:text-lg">
          Keyboards, audio, displays and carry — built properly, shipped fast, and backed by people who
          actually use the stuff.
        </p>
        <div class="mt-7 flex flex-wrap justify-center gap-3">
          <Button size="lg" class="bg-white text-[#5b13c0] shadow-[0_12px_32px_-4px_rgba(79,38,158,0.12)] hover:bg-white/90" as-child>
            <a href="#shop">Shop now</a>
          </Button>
          <Button size="lg" variant="outline" class="border-white/50 bg-transparent text-white hover:bg-white/15 hover:text-white" as-child>
            <RouterLink to="/cart">View cart</RouterLink>
          </Button>
        </div>
      </div>
    </section>

    <div class="mx-auto w-full max-w-6xl px-4">

    <!-- Shop perks -->
    <section class="grid gap-4 py-8 sm:grid-cols-3">
      <Card>
        <CardHeader>
          <Truck class="size-6" />
          <CardTitle>Fast, tracked shipping</CardTitle>
          <CardDescription>Orders ship within two business days. You get a tracking link as soon as yours leaves.</CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <RotateCcw class="size-6" />
          <CardTitle>30-day returns</CardTitle>
          <CardDescription>Changed your mind? Send it back within 30 days for a full refund — no forms, no fuss.</CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <ShieldCheck class="size-6" />
          <CardTitle>Secure checkout</CardTitle>
          <CardDescription>Pay by card or with Obsidian Pay. Your card details go straight to the payment processor.</CardDescription>
        </CardHeader>
      </Card>
    </section>

    <!-- Shop -->
    <section id="shop" class="scroll-mt-20 pb-16">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="font-mono text-[11px] tracking-[0.3em] text-primary uppercase">The catalogue</p>
          <h2 class="brand-display mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Shop</h2>
          <p class="text-sm text-muted-foreground">Free shipping over $75 · 30-day returns</p>
        </div>
        <div class="relative w-full sm:max-w-xs">
          <Search class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="query" placeholder="Search products…" class="pl-9" @keyup.enter="load" @change="load" />
        </div>
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
        <Button
          v-for="c in allCategories"
          :key="c"
          size="sm"
          :variant="category === c ? 'default' : 'outline'"
          @click="category = c; load()"
        >
          {{ c }}
        </Button>
      </div>

      <p v-if="error" class="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        We couldn't load the catalogue just now. Please refresh the page in a moment.
      </p>

      <div v-if="loading" class="mt-6 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <Skeleton v-for="n in 8" :key="n" class="aspect-[4/5] w-full" />
      </div>
      <p v-else-if="products.length === 0" class="mt-6 text-sm text-muted-foreground">No products match.</p>
      <div v-else class="mt-6 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <ProductCard v-for="p in products" :key="p.id" :product="p" />
      </div>

    </section>
    </div>
  </main>
</template>
