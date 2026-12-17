<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Eye, Loader2, RefreshCw, Upload } from 'lucide-vue-next'

import { onMounted, reactive, ref } from 'vue'

import { toast } from 'vue-sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { api, money, statusLabel, type Order } from '@/lib/api'

const token = ref(sessionStorage.getItem('demoshop-admin-token') || '')
const orders = ref<any[]>([])
const events = ref<any[]>([])
const busy = ref('')
const inspect = ref<any>(null)
const inspectOpen = ref(false)
const error = ref('')

const productForm = reactive({
  name: '',
  description: '',
  price: '',
  category: 'General',
  stock: '25',
  imageUrl: '',
})
const imageKey = ref('')
const imageFile = ref<File | null>(null)

function headers() {
  return { 'x-admin-token': token.value }
}

async function loadAll() {
  error.value = ''
  try {
    sessionStorage.setItem('demoshop-admin-token', token.value)
    const [o, e] = await Promise.all([
      api<{ orders: any[] }>('/api/admin/orders', { headers: headers() }),
      api<{ events: any[] }>('/api/admin/webhook-events', { headers: headers() }),
    ])
    orders.value = o.orders
    events.value = e.events
  } catch (err) {
    error.value = (err as Error).message
  }
}

async function uploadImage(file: File) {
  const presigned = await api<{ putUrl: string; key: string }>('/api/uploads/presign', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ filename: file.name, contentType: file.type || 'image/jpeg' }),
  })
  const res = await fetch(presigned.putUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type || 'image/jpeg' } })
  if (!res.ok) throw new Error(`S3 upload failed (${res.status})`)
  imageKey.value = presigned.key
  toast.success('Image uploaded to S3', { description: presigned.key })
}

async function createProduct() {
  busy.value = 'product'
  try {
    if (imageFile.value) await uploadImage(imageFile.value)
    const created = await api<any>('/api/admin/products', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        name: productForm.name,
        description: productForm.description,
        priceCents: Math.round(Number(productForm.price) * 100),
        category: productForm.category,
        stock: Number(productForm.stock),
        imageUrl: productForm.imageUrl || undefined,
        imageKey: imageKey.value || undefined,
      }),
    })
    toast.success(`Created “${created.name}”`, { description: `/${created.slug}` })
    productForm.name = ''
    productForm.description = ''
    productForm.price = ''
    imageKey.value = ''
    imageFile.value = null
  } catch (e) {
    toast.error('Could not create product', { description: (e as Error).message })
  } finally {
    busy.value = ''
  }
}

async function refund(order: Order) {
  if (!confirm(`Refund order ${order.order_number} in full via Hyperswitch?`)) return
  busy.value = `refund-${order.order_number}`
  try {
    const refund = await api<any>(`/api/admin/orders/${order.order_number}/refund`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ reason: 'requested_by_customer' }),
    })
    toast.success(`Refund ${refund.refund_id} — ${refund.status}`)
    await loadAll()
  } catch (e) {
    toast.error('Refund failed', { description: (e as Error).message })
  } finally {
    busy.value = ''
  }
}

async function inspectPayment(order: Order) {
  if (!order.payment_id) return
  busy.value = `inspect-${order.order_number}`
  try {
    inspect.value = await api<any>(`/api/admin/payments/${order.payment_id}`, { headers: headers() })
    inspectOpen.value = true
  } catch (e) {
    toast.error('Could not retrieve payment', { description: (e as Error).message })
  } finally {
    busy.value = ''
  }
}

onMounted(() => {
  if (token.value) loadAll()
})
</script>

<template>
  <main class="mx-auto w-full max-w-6xl px-4 py-8">
    <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Store admin</h1>
    <p class="mt-1 max-w-2xl text-sm text-muted-foreground">
      Token-gated demo tools: create products (images upload straight to S3 via presigned URLs), inspect
      orders, issue Hyperswitch refunds, and watch webhook deliveries land.
    </p>

    <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:items-end">
      <div class="w-full space-y-1.5 sm:max-w-sm">
        <Label for="admin-token">Admin token (DEMO_ADMIN_TOKEN)</Label>
        <Input id="admin-token" v-model="token" type="password" placeholder="demo-admin-token" />
      </div>
      <Button :disabled="!token" @click="loadAll">
        <RefreshCw class="size-4" /> Load data
      </Button>
    </div>
    <p v-if="error" class="mt-3 text-sm text-destructive">{{ error }}</p>

    <Tabs default-value="orders" class="mt-8">
      <TabsList class="grid w-full grid-cols-3 sm:w-auto">
        <TabsTrigger value="orders">Orders</TabsTrigger>
        <TabsTrigger value="products">New product</TabsTrigger>
        <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
      </TabsList>

      <TabsContent value="orders" class="pt-4">
        <div class="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead class="hidden sm:table-cell">Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead class="text-right">Amount</TableHead>
                <TableHead class="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="order in orders" :key="order.id">
                <TableCell>
                  <RouterLink class="font-mono text-xs hover:underline" :to="`/orders/${order.order_number}`">
                    {{ order.order_number }}
                  </RouterLink>
                  <p class="text-[11px] text-muted-foreground">{{ order.payment_kind || '—' }}</p>
                </TableCell>
                <TableCell class="hidden max-w-48 truncate sm:table-cell">{{ order.customer_email }}</TableCell>
                <TableCell><Badge variant="secondary">{{ statusLabel(order.status) }}</Badge></TableCell>
                <TableCell class="text-right font-mono">{{ money(order.amount_cents, order.currency) }}</TableCell>
                <TableCell>
                  <div class="flex justify-end gap-1">
                    <Button v-if="order.payment_id" variant="outline" size="icon" title="Inspect payment in Hyperswitch" @click="inspectPayment(order)">
                      <Eye class="size-4" />
                    </Button>
                    <Button
                      v-if="order.payment_id && (order.status === 'paid')"
                      variant="outline"
                      size="sm"
                      :disabled="busy === `refund-${order.order_number}`"
                      @click="refund(order)"
                    >
                      <Loader2 v-if="busy === `refund-${order.order_number}`" class="size-4 animate-spin" /> Refund
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
              <TableRow v-if="orders.length === 0">
                <TableCell colspan="5" class="text-center text-muted-foreground">No orders yet — place one from the shop.</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="products" class="pt-4">
        <form class="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="createProduct">
          <div class="space-y-1.5 sm:col-span-2">
            <Label>Name</Label>
            <Input v-model="productForm.name" required />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label>Description</Label>
            <Textarea v-model="productForm.description" rows="3" />
          </div>
          <div class="space-y-1.5">
            <Label>Price (BZD)</Label>
            <Input v-model="productForm.price" inputmode="decimal" required placeholder="49.00" />
          </div>
          <div class="space-y-1.5">
            <Label>Category</Label>
            <Input v-model="productForm.category" />
          </div>
          <div class="space-y-1.5">
            <Label>Stock</Label>
            <Input v-model="productForm.stock" inputmode="numeric" />
          </div>
          <div class="space-y-1.5">
            <Label>Image URL (or upload below)</Label>
            <Input v-model="productForm.imageUrl" placeholder="https://…" />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label>Upload product image to S3</Label>
            <Input type="file" accept="image/*" @change="imageFile = ($event.target as HTMLInputElement).files?.[0] || null" />
            <p class="text-xs text-muted-foreground">Uploaded via a short-lived presigned PUT URL to the <code>assets</code> bucket; shown via presigned GET URLs.</p>
          </div>
          <Button type="submit" :disabled="busy === 'product'" class="w-full sm:w-auto">
            <Loader2 v-if="busy === 'product'" class="size-4 animate-spin" />
            <Upload v-else class="size-4" /> Create product
          </Button>
        </form>
      </TabsContent>

      <TabsContent value="webhooks" class="pt-4">
        <div class="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Signature</TableHead>
                <TableHead class="hidden md:table-cell">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="event in events" :key="event.id">
                <TableCell>{{ event.source }}</TableCell>
                <TableCell class="font-mono text-xs">{{ event.event_type || '—' }}</TableCell>
                <TableCell>
                  <Badge v-if="event.signature_ok === true" variant="secondary">valid</Badge>
                  <Badge v-else-if="event.signature_ok === false" variant="destructive">invalid</Badge>
                  <span v-else class="text-muted-foreground">unverified</span>
                </TableCell>
                <TableCell class="hidden md:table-cell">{{ new Date(event.created_at).toLocaleString() }}</TableCell>
              </TableRow>
              <TableRow v-if="events.length === 0">
                <TableCell colspan="4" class="text-center text-muted-foreground">No webhook events received yet.</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </TabsContent>
    </Tabs>

    <Dialog v-model:open="inspectOpen">
      <DialogContent class="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Hyperswitch payment</DialogTitle>
          <DialogDescription>Live retrieve (force_sync) with attempts &amp; captures expanded — includes the order_details cart we sent.</DialogDescription>
        </DialogHeader>
        <pre class="overflow-x-auto rounded-lg bg-muted p-3 text-[11px]">{{ JSON.stringify(inspect, null, 2) }}</pre>
      </DialogContent>
    </Dialog>
  </main>
</template>
