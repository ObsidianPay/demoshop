<script setup lang="ts">
import { ArrowRight, RotateCcw, ShieldCheck, Truck } from '@lucide/vue'

import { computed, onMounted, ref } from 'vue'

import { RouterLink } from 'vue-router'

import HowPayingWorks from '@/components/HowPayingWorks.vue'
import ObsidianMark from '@/components/ObsidianMark.vue'
import ProductCard from '@/components/ProductCard.vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { api, getConfig, type Category, type Product } from '@/lib/api'

const products = ref<Product[]>([])
const categories = ref<Category[]>([])
const loading = ref(true)
const failed = ref(false)

const testMode = ref(true)
getConfig().then((c) => (testMode.value = c.testMode)).catch(() => {})

onMounted(async () => {
  try {
    const res = await api<{ products: Product[]; categories: Category[] }>('/api/products')
    products.value = res.products
    categories.value = res.categories
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
})

const featured = computed(() => products.value.filter((p) => p.category !== 'Extras').slice(0, 4))
const smallThings = computed(() => products.value.filter((p) => p.price_cents <= 4000))
const tile = (category: string) => products.value.find((p) => p.category === category)?.imageUrl
</script>

<template>
  <main>
    <!-- Hero -->
    <section class="container-shop pt-8 sm:pt-12">
      <div class="grid overflow-hidden rounded-2xl bg-secondary lg:grid-cols-[1.05fr_1fr]">
        <div class="flex flex-col justify-center gap-6 p-8 sm:p-12 lg:p-14">
          <p class="eyebrow">The winter desk edit</p>
          <h1 class="text-4xl leading-[1.05] text-balance sm:text-5xl lg:text-[3.4rem]">
            Desk gear that earns its place.
          </h1>
          <p class="max-w-md text-base leading-relaxed text-muted-foreground">
            Keyboards, audio, lighting and carry, chosen because they last. Delivered free anywhere in Belize.
          </p>
          <div class="flex flex-wrap gap-3">
            <Button size="lg" as-child>
              <RouterLink to="/shop">Shop the collection <ArrowRight class="size-4" /></RouterLink>
            </Button>
            <Button size="lg" variant="outline" class="bg-transparent" as-child>
              <RouterLink to="/about">How paying works</RouterLink>
            </Button>
          </div>
        </div>
        <div class="relative min-h-72 lg:min-h-[30rem]">
          <img
            src="https://images.unsplash.com/photo-1593062096033-9a26b09da705?q=80&w=1400&auto=format&fit=crop"
            alt="A wooden desk with a laptop, lamp and plant in a dim room"
            class="absolute inset-0 size-full object-cover"
          />
        </div>
      </div>
    </section>

    <!-- Promises -->
    <section class="container-shop">
      <ul class="grid gap-px overflow-hidden border-y sm:grid-cols-3 sm:border-x-0 mt-8 bg-border">
        <li class="flex items-center gap-3 bg-background py-5 sm:px-6">
          <Truck class="size-5 shrink-0 text-primary" />
          <span class="text-sm"><strong class="font-medium">Free delivery</strong> anywhere in Belize</span>
        </li>
        <li class="flex items-center gap-3 bg-background py-5 sm:px-6">
          <RotateCcw class="size-5 shrink-0 text-primary" />
          <span class="text-sm"><strong class="font-medium">30-day returns</strong>, refunded to how you paid</span>
        </li>
        <li class="flex items-center gap-3 bg-background py-5 sm:px-6">
          <ShieldCheck class="size-5 shrink-0 text-primary" />
          <span class="text-sm"><strong class="font-medium">Pay with Obsidian</strong>, confirmed with a code</span>
        </li>
      </ul>
    </section>

    <!-- Featured -->
    <section class="container-shop mt-16">
      <div class="flex items-end justify-between gap-4">
        <div>
          <p class="eyebrow">Bestsellers and new</p>
          <h2 class="mt-2 text-3xl">Customer favourites</h2>
        </div>
        <RouterLink to="/shop" class="hidden text-sm font-medium underline-offset-4 hover:underline sm:block">
          View all products
        </RouterLink>
      </div>
      <p v-if="failed" class="mt-8 rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
        The catalogue isn't loading right now. Please try again in a moment.
      </p>
      <div class="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
        <template v-if="loading">
          <div v-for="n in 4" :key="n"><Skeleton class="aspect-[4/5] w-full rounded-xl" /><Skeleton class="mt-3 h-4 w-2/3" /></div>
        </template>
        <ProductCard v-for="p in featured" v-else :key="p.id" :product="p" />
      </div>
    </section>

    <!-- Categories -->
    <section class="container-shop mt-20">
      <h2 class="text-3xl">Shop by category</h2>
      <div class="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
        <RouterLink
          v-for="c in categories.filter((c) => c.category !== 'Extras')"
          :key="c.category"
          :to="`/shop?category=${encodeURIComponent(c.category)}`"
          class="group relative aspect-[5/4] overflow-hidden rounded-xl bg-muted"
        >
          <img v-if="tile(c.category)" :src="tile(c.category)!" alt="" class="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
          <span class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/0" />
          <span class="absolute bottom-4 left-4 text-white">
            <span class="block font-serif text-xl">{{ c.category }}</span>
            <span class="text-xs text-white/80">{{ c.count }} {{ c.count === 1 ? 'product' : 'products' }}</span>
          </span>
        </RouterLink>
      </div>
    </section>

    <!-- Paying with Obsidian Pay -->
    <section class="container-shop mt-20">
      <div class="rounded-2xl border bg-card p-8 sm:p-12">
        <div class="flex flex-wrap items-center gap-3">
          <ObsidianMark class="size-8" />
          <div>
            <p class="eyebrow">How you pay here</p>
            <h2 class="mt-1 text-3xl">Pay with Obsidian</h2>
          </div>
        </div>
        <p class="mt-4 max-w-2xl text-muted-foreground">
          This store takes payments with Obsidian Pay, Belize's digital wallet and card. Here's what paying looks
          like from your side.
        </p>
        <div class="mt-10"><HowPayingWorks /></div>
      </div>
    </section>

    <!-- Small things -->
    <section v-if="smallThings.length" class="container-shop mt-20">
      <div class="grid items-center gap-10 rounded-2xl bg-accent p-8 sm:p-12 lg:grid-cols-[1fr_2fr]">
        <div>
          <p class="eyebrow text-accent-foreground/70">Want to try it?</p>
          <h2 class="mt-2 text-3xl text-accent-foreground">{{ testMode ? 'Try a checkout' : 'Start small' }}</h2>
          <p v-if="testMode" class="mt-3 text-sm leading-relaxed text-accent-foreground/80">
            This store runs on Obsidian Pay's sandbox, so no money moves. Pay with any card number and name, and the
            code <span class="font-mono font-semibold">123456</span>.
          </p>
          <p v-else class="mt-3 text-sm leading-relaxed text-accent-foreground/80">
            Payments here are real Obsidian Pay payments. These cost a few dollars, so you can see the whole checkout
            for very little.
          </p>
        </div>
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <ProductCard v-for="p in smallThings.slice(0, 3)" :key="p.id" :product="p" />
        </div>
      </div>
    </section>
  </main>
</template>
