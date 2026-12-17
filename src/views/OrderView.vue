<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'

import { onMounted, ref } from 'vue'

import { useRoute } from 'vue-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { api, money, statusLabel, type Order } from '@/lib/api'

const route = useRoute()
const order = ref<Order | null>(null)
const loading = ref(true)
const error = ref('')
const refreshing = ref(false)

async function load(refresh = false) {
  refreshing.value = refresh
  try {
    order.value = await api<Order>(`/api/orders/${route.params.orderNumber}${refresh ? '?refresh=1' : ''}`)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

onMounted(() => load())
</script>

<template>
  <main class="mx-auto w-full max-w-3xl px-4 py-8">
    <Skeleton v-if="loading" class="h-64 w-full" />
    <p v-else-if="error" class="text-sm text-destructive">{{ error }}</p>
    <Card v-else-if="order">
      <CardHeader>
        <div class="flex flex-wrap items-center gap-2">
          <CardTitle>Order {{ order.order_number }}</CardTitle>
          <Badge>{{ statusLabel(order.status) }}</Badge>
          <Button variant="outline" size="sm" class="ml-auto" :disabled="refreshing" @click="load(true)">
            <RefreshCw class="size-4" :class="refreshing && 'animate-spin'" /> Refresh status
          </Button>
        </div>
        <CardDescription>
          {{ order.customer_name }} · {{ order.customer_email }} ·
          {{ new Date(order.created_at).toLocaleString() }}
          <span v-if="order.payment_kind"> · {{ order.payment_kind }}</span>
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <ul class="space-y-2 text-sm">
          <li v-for="(item, i) in order.items" :key="i" class="flex justify-between gap-3">
            <span class="min-w-0 truncate">{{ item.name || `Product #${item.productId}` }} <span class="text-muted-foreground">×{{ item.qty }}</span></span>
            <span>{{ money(item.unitPriceCents * item.qty, order.currency) }}</span>
          </li>
        </ul>
        <p class="flex justify-between border-t pt-3 font-semibold">
          <span>Total</span><span class="font-mono">{{ money(order.amount_cents, order.currency) }}</span>
        </p>
        <div class="space-y-1 font-mono text-xs break-all text-muted-foreground">
          <p v-if="order.payment_id">payment_id: {{ order.payment_id }}</p>
          <p v-if="order.checkout_session_id">checkout session: {{ order.checkout_session_id }}</p>
        </div>
      </CardContent>
    </Card>
  </main>
</template>
