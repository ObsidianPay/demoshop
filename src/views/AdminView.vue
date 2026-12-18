<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Loader2, RefreshCw, Upload } from '@lucide/vue'

import { onMounted, reactive, ref } from 'vue'

import { RouterLink } from 'vue-router'

import { toast } from 'vue-sonner'

import BehindTheScenes from '@/components/BehindTheScenes.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { api, money, statusLabel, type OrderStatus } from '@/lib/api'

interface AdminOrder {
  id: string
  order_number: string
  customer_email: string
  status: OrderStatus
  amount_cents: number
  refunded_cents: number
  currency: string
  payment_id: string | null
  created_at: string
}

const token = ref(sessionStorage.getItem('meridian-admin-token') || '')
const signedIn = ref(false)
const orders = ref<AdminOrder[]>([])
const events = ref<any[]>([])
const busy = ref('')
const error = ref('')

const refundFor = ref<AdminOrder | null>(null)
const refundAmount = ref('')
const refundReason = ref('')
const eventsFor = ref<AdminOrder | null>(null)

const productForm = reactive({ name: '', description: '', price: '', category: 'Desk', stock: '25', imageUrl: '' })
const imageFile = ref<File | null>(null)

const headers = () => ({ 'x-admin-token': token.value })

async function loadAll() {
  error.value = ''
  busy.value = 'load'
  try {
    const [o, e] = await Promise.all([
      api<{ orders: AdminOrder[] }>('/api/admin/orders', { headers: headers() }),
      api<{ events: any[] }>('/api/admin/webhook-events', { headers: headers() }),
    ])
    orders.value = o.orders
    events.value = e.events
    signedIn.value = true
    sessionStorage.setItem('meridian-admin-token', token.value)
  } catch (err) {
    error.value = (err as Error).message
    signedIn.value = false
  } finally {
    busy.value = ''
  }
}

function openRefund(order: AdminOrder) {
  refundFor.value = order
  refundAmount.value = ((order.amount_cents - order.refunded_cents) / 100).toFixed(2)
  refundReason.value = ''
}

async function submitRefund() {
  const order = refundFor.value
  if (!order) return
  busy.value = 'refund'
  try {
    const refund = await api<any>(`/api/admin/orders/${order.order_number}/refund`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ amountCents: Math.round(Number(refundAmount.value) * 100), reason: refundReason.value || undefined }),
    })
    if (refund.status === 'failed') toast.error('Refund failed', { description: refund.error_code || refund.error_message })
    else toast.success(`Refund ${refund.status}`, { description: refund.refund_id })
    refundFor.value = null
    await loadAll()
  } catch (e) {
    toast.error("Couldn't refund", { description: (e as Error).message })
  } finally {
    busy.value = ''
  }
}

async function createProduct() {
  busy.value = 'product'
  try {
    let imageKey: string | undefined
    if (imageFile.value) {
      const file = imageFile.value
      const presigned = await api<{ putUrl: string; key: string }>('/api/uploads/presign', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ filename: file.name, contentType: file.type || 'image/jpeg' }),
      })
      const res = await fetch(presigned.putUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type || 'image/jpeg' } })
      if (!res.ok) throw new Error(`Image upload failed (${res.status})`)
      imageKey = presigned.key
    }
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
        imageKey,
      }),
    })
    toast.success(`Created ${created.name}`)
    Object.assign(productForm, { name: '', description: '', price: '', imageUrl: '' })
    imageFile.value = null
  } catch (e) {
    toast.error("Couldn't create the product", { description: (e as Error).message })
  } finally {
    busy.value = ''
  }
}

onMounted(() => {
  document.title = 'Store admin · Meridian Supply Co.'
  if (token.value) loadAll()
})
</script>

<template>
  <main class="container-shop pt-10">
    <p class="eyebrow">Behind the counter</p>
    <h1 class="mt-2 text-4xl">Store admin</h1>
    <p class="mt-2 max-w-2xl text-sm text-muted-foreground">
      What the shop's staff see: orders, refunds through Obsidian Pay's Payments API, and every webhook that arrives.
      Signed in with the server's DEMO_ADMIN_TOKEN.
    </p>

    <form v-if="!signedIn" class="mt-8 flex max-w-md flex-col gap-3 sm:flex-row sm:items-end" @submit.prevent="loadAll">
      <div class="flex-1 space-y-1.5">
        <Label for="admin-token">Admin token</Label>
        <Input id="admin-token" v-model="token" type="password" autocomplete="off" />
      </div>
      <Button type="submit" :disabled="!token || busy === 'load'">
        <Loader2 v-if="busy === 'load'" class="size-4 animate-spin" /> Sign in
      </Button>
    </form>
    <p v-if="error" class="mt-3 text-sm text-destructive">{{ error }}</p>

    <Tabs v-if="signedIn" default-value="orders" class="mt-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
          <TabsTrigger value="products">New product</TabsTrigger>
        </TabsList>
        <Button variant="outline" size="sm" :disabled="busy === 'load'" @click="loadAll">
          <RefreshCw class="size-4" :class="busy === 'load' && 'animate-spin'" /> Refresh
        </Button>
      </div>

      <TabsContent value="orders" class="pt-4">
        <div class="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead class="hidden md:table-cell">Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead class="text-right">Total</TableHead>
                <TableHead class="hidden text-right sm:table-cell">Refunded</TableHead>
                <TableHead class="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="order in orders" :key="order.id">
                <TableCell>
                  <RouterLink class="font-mono text-xs hover:underline" :to="`/orders/${order.order_number}`">{{ order.order_number }}</RouterLink>
                  <p class="text-xs text-muted-foreground">{{ new Date(order.created_at).toLocaleString() }}</p>
                </TableCell>
                <TableCell class="hidden max-w-56 truncate md:table-cell">{{ order.customer_email }}</TableCell>
                <TableCell><Badge variant="secondary">{{ statusLabel[order.status] || order.status }}</Badge></TableCell>
                <TableCell class="text-right tabular-nums">{{ money(order.amount_cents, order.currency) }}</TableCell>
                <TableCell class="hidden text-right tabular-nums sm:table-cell">
                  {{ order.refunded_cents ? money(order.refunded_cents, order.currency) : '—' }}
                </TableCell>
                <TableCell>
                  <div class="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" @click="eventsFor = order">Steps</Button>
                    <Button
                      v-if="['paid', 'partially_refunded'].includes(order.status)"
                      variant="outline"
                      size="sm"
                      @click="openRefund(order)"
                    >
                      Refund
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
              <TableRow v-if="orders.length === 0">
                <TableCell colspan="6" class="py-10 text-center text-muted-foreground">No orders yet.</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="webhooks" class="pt-4">
        <div class="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Signature</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead class="hidden md:table-cell">Received</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="event in events" :key="event.id">
                <TableCell class="font-mono text-xs">{{ event.event_type || '—' }}</TableCell>
                <TableCell>
                  <Badge v-if="event.signature_ok === true" variant="secondary">valid</Badge>
                  <Badge v-else-if="event.signature_ok === false" variant="destructive">invalid: ignored</Badge>
                  <span v-else class="text-xs text-muted-foreground">no signing key set</span>
                </TableCell>
                <TableCell class="font-mono text-xs">{{ event.payload?.content?.object?.payment_id || '—' }}</TableCell>
                <TableCell class="hidden md:table-cell">{{ new Date(event.created_at).toLocaleString() }}</TableCell>
              </TableRow>
              <TableRow v-if="events.length === 0">
                <TableCell colspan="4" class="py-10 text-center text-muted-foreground">No webhooks received yet.</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="products" class="pt-4">
        <form class="grid max-w-xl gap-4 rounded-xl border bg-card p-6 sm:grid-cols-2" @submit.prevent="createProduct">
          <div class="space-y-1.5 sm:col-span-2"><Label for="p-name">Name</Label><Input id="p-name" v-model="productForm.name" required /></div>
          <div class="space-y-1.5 sm:col-span-2"><Label for="p-desc">Description</Label><Textarea id="p-desc" v-model="productForm.description" rows="3" /></div>
          <div class="space-y-1.5"><Label for="p-price">Price (BZD)</Label><Input id="p-price" v-model="productForm.price" inputmode="decimal" required placeholder="49.00" /></div>
          <div class="space-y-1.5"><Label for="p-cat">Category</Label><Input id="p-cat" v-model="productForm.category" /></div>
          <div class="space-y-1.5"><Label for="p-stock">Stock</Label><Input id="p-stock" v-model="productForm.stock" inputmode="numeric" /></div>
          <div class="space-y-1.5"><Label for="p-img">Image URL</Label><Input id="p-img" v-model="productForm.imageUrl" placeholder="https://" /></div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="p-file">Or upload an image</Label>
            <Input id="p-file" type="file" accept="image/*" @change="imageFile = ($event.target as HTMLInputElement).files?.[0] || null" />
            <p class="text-xs text-muted-foreground">Uploaded straight to S3 with a short-lived presigned URL.</p>
          </div>
          <Button type="submit" :disabled="busy === 'product'" class="sm:w-fit">
            <Loader2 v-if="busy === 'product'" class="size-4 animate-spin" /><Upload v-else class="size-4" /> Create product
          </Button>
        </form>
      </TabsContent>
    </Tabs>

    <Dialog :open="!!refundFor" @update:open="(v: boolean) => !v && (refundFor = null)">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Refund {{ refundFor?.order_number }}</DialogTitle>
          <DialogDescription>
            Paid from the store's Obsidian Pay balance. Up to
            {{ refundFor ? money(refundFor.amount_cents - refundFor.refunded_cents, refundFor.currency) : '' }} is left to refund.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4">
          <div class="space-y-1.5"><Label for="r-amount">Amount (BZD)</Label><Input id="r-amount" v-model="refundAmount" inputmode="decimal" /></div>
          <div class="space-y-1.5"><Label for="r-reason">Reason the customer sees (optional)</Label><Input id="r-reason" v-model="refundReason" /></div>
        </div>
        <DialogFooter>
          <Button variant="ghost" @click="refundFor = null">Cancel</Button>
          <Button :disabled="busy === 'refund'" @click="submitRefund">
            <Loader2 v-if="busy === 'refund'" class="size-4 animate-spin" /> Refund
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="!!eventsFor" @update:open="(v: boolean) => !v && (eventsFor = null)">
      <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{{ eventsFor?.order_number }}</DialogTitle>
          <DialogDescription>Every step the server took with Obsidian Pay for this order.</DialogDescription>
        </DialogHeader>
        <BehindTheScenes v-if="eventsFor" :order-number="eventsFor.order_number" default-open />
      </DialogContent>
    </Dialog>
  </main>
</template>
