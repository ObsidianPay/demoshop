<script setup lang="ts">
import { Search, X } from '@lucide/vue'

import { computed, ref, watch } from 'vue'

import { useRoute, useRouter } from 'vue-router'

import ProductCard from '@/components/ProductCard.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { api, type Category, type Product } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const products = ref<Product[]>([])
const categories = ref<Category[]>([])
const loading = ref(true)
const failed = ref(false)

const category = computed(() => String(route.query.category || 'All'))
const sort = computed(() => String(route.query.sort || 'featured'))
const search = ref(String(route.query.q || ''))
const total = computed(() => categories.value.reduce((s, c) => s + c.count, 0))

async function load() {
  loading.value = true
  failed.value = false
  try {
    const params = new URLSearchParams({ sort: sort.value })
    if (category.value !== 'All') params.set('category', category.value)
    if (route.query.q) params.set('q', String(route.query.q))
    const res = await api<{ products: Product[]; categories: Category[] }>(`/api/products?${params}`)
    products.value = res.products
    categories.value = res.categories
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
watch(() => route.query, load, { immediate: true })

function setQuery(patch: Record<string, string | undefined>) {
  const query = { ...route.query, ...patch }
  for (const k of Object.keys(query)) if (!query[k] || query[k] === 'All') delete query[k]
  router.replace({ query })
}
function submitSearch() {
  setQuery({ q: search.value.trim() || undefined })
}
function clearSearch() {
  search.value = ''
  setQuery({ q: undefined })
}
</script>

<template>
  <main class="container-shop pt-10">
    <div class="flex flex-col gap-6 border-b pb-8 md:flex-row md:items-end md:justify-between">
      <div>
        <p class="eyebrow">Meridian Supply Co.</p>
        <h1 class="mt-2 text-4xl">{{ category === 'All' ? 'All products' : category }}</h1>
      </div>
      <form class="relative w-full md:max-w-xs" role="search" @submit.prevent="submitSearch">
        <Search class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input v-model="search" type="search" placeholder="Search the shop" class="bg-card pr-9 pl-9" aria-label="Search the shop" />
        <button
          v-if="route.query.q"
          type="button"
          class="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label="Clear search"
          @click="clearSearch"
        >
          <X class="size-4" />
        </button>
      </form>
    </div>

    <div class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Button
          size="sm"
          class="shrink-0 rounded-full"
          :variant="category === 'All' ? 'default' : 'outline'"
          @click="setQuery({ category: undefined })"
        >
          All <span class="opacity-60">{{ total }}</span>
        </Button>
        <Button
          v-for="c in categories"
          :key="c.category"
          size="sm"
          class="shrink-0 rounded-full"
          :variant="category === c.category ? 'default' : 'outline'"
          @click="setQuery({ category: c.category })"
        >
          {{ c.category }} <span class="opacity-60">{{ c.count }}</span>
        </Button>
      </div>
      <Select :model-value="sort" @update:model-value="setQuery({ sort: String($event) })">
        <SelectTrigger class="w-full bg-card sm:w-48" aria-label="Sort by"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="featured">Featured</SelectItem>
          <SelectItem value="price-asc">Price: low to high</SelectItem>
          <SelectItem value="price-desc">Price: high to low</SelectItem>
          <SelectItem value="newest">Newest</SelectItem>
        </SelectContent>
      </Select>
    </div>

    <p v-if="route.query.q && !loading" class="mt-6 text-sm text-muted-foreground">
      {{ products.length }} {{ products.length === 1 ? 'result' : 'results' }} for “{{ route.query.q }}”
    </p>
    <p v-if="failed" class="mt-8 rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
      The catalogue isn't loading right now. Please try again in a moment.
    </p>

    <div class="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      <template v-if="loading">
        <div v-for="n in 8" :key="n"><Skeleton class="aspect-[4/5] w-full rounded-xl" /><Skeleton class="mt-3 h-4 w-2/3" /></div>
      </template>
      <ProductCard v-for="p in products" v-else :key="p.id" :product="p" />
    </div>
    <div v-if="!loading && !failed && products.length === 0" class="py-20 text-center">
      <p class="font-serif text-2xl">Nothing matches that</p>
      <p class="mt-2 text-sm text-muted-foreground">Try another word, or browse everything.</p>
      <Button class="mt-6" variant="outline" @click="router.replace({ query: {} }); search = ''">Show all products</Button>
    </div>
  </main>
</template>
