<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'

import { onMounted, ref } from 'vue'

import { RouterLink } from 'vue-router'

import HowPayingWorks from '@/components/HowPayingWorks.vue'
import ObsidianMark from '@/components/ObsidianMark.vue'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { getConfig, type PublicConfig } from '@/lib/api'

const config = ref<PublicConfig | null>(null)
onMounted(async () => {
  document.title = 'How this store works · Meridian Supply Co.'
  config.value = await getConfig().catch(() => null)
})

const flow = [
  {
    who: 'Your browser',
    what: 'You fill in your details and press Continue to payment.',
    file: 'src/views/CheckoutView.vue',
  },
  {
    who: "The store's server",
    what: 'Creates the order from its own prices, then the payment: POST /payments with its secret API key. Only the payment\'s client_secret goes back to the browser.',
    file: 'server/commands/createPaymentIntent.mjs',
  },
  {
    who: 'Your browser',
    what: "Obsidian Pay's web SDK shows the payment form, using the store's publishable key and that client_secret. Pay sends you to Obsidian Pay.",
    file: 'src/views/CheckoutView.vue',
  },
  {
    who: 'Obsidian Pay',
    what: 'You enter your card and confirm with a one-time code, on checkout.obsidianpay.bz. The store never sees your card.',
    file: null,
  },
  {
    who: "The store's server",
    what: "You come back with the result in the URL. Anyone can edit a URL, so the server checks its signature and then reads the payment itself: GET /payments/{id}.",
    file: 'server/commands/handleReturn.mjs',
  },
  {
    who: "The store's server",
    what: 'Obsidian Pay also sends a signed webhook. The server checks its HMAC-SHA512 signature before acting on it, so an order is confirmed even if you close the tab.',
    file: 'server/commands/recordWebhook.mjs',
  },
]
const src = (file: string) => `${config.value?.sourceUrl ?? 'https://github.com/ObsidianPay/demoshop'}/blob/main/${file}`
</script>

<template>
  <main>
    <section class="container-shop max-w-3xl pt-14 text-center">
      <ObsidianMark class="mx-auto size-12" />
      <p class="eyebrow mt-6">About this store</p>
      <h1 class="mt-3 text-4xl text-balance sm:text-5xl">A real checkout, in a pretend shop</h1>
      <p class="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
        Meridian Supply Co. doesn't exist. It's here so you can see what buying from an online store that takes Obsidian
        Pay is like, and how such a store is built.
      </p>
    </section>

    <section class="container-shop mt-16 max-w-4xl">
      <div class="rounded-2xl border bg-card p-8 sm:p-10">
        <p class="eyebrow">For shoppers</p>
        <h2 class="mt-2 text-3xl">Paying here</h2>
        <div class="mt-8"><HowPayingWorks /></div>
        <Accordion type="single" collapsible class="mt-8 border-t">
          <AccordionItem value="real">
            <AccordionTrigger class="text-base">Is it real money?</AccordionTrigger>
            <AccordionContent class="text-muted-foreground">
              <template v-if="config?.testMode">
                No. This copy of the store uses Obsidian Pay's sandbox: pay with any card number and name, and the code
                123456. Nothing is shipped.
              </template>
              <template v-else>
                Yes. Payments here are real Obsidian Pay payments from your wallet, so try it with something small, like the
                sticker pack. Nothing is shipped.
              </template>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="account">
            <AccordionTrigger class="text-base">What do I need?</AccordionTrigger>
            <AccordionContent class="text-muted-foreground">
              An Obsidian Pay account and card, with online payments switched on for the card in the Obsidian Pay app.
              <a href="https://obsidianpay.bz/register" class="font-medium text-foreground underline" target="_blank" rel="noopener">Open an account</a>.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="safe">
            <AccordionTrigger class="text-base">Does the store see my card?</AccordionTrigger>
            <AccordionContent class="text-muted-foreground">
              No. You type your card on Obsidian Pay's page, and each payment is confirmed with a one-time code. The store
              only learns whether the payment went through.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="wrong">
            <AccordionTrigger class="text-base">What if a payment fails?</AccordionTrigger>
            <AccordionContent class="text-muted-foreground">
              Nothing is taken, your cart is kept, and you can try again straight away. A wrong code ends that attempt, so
              start a new one from the checkout.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </section>

    <section id="behind-the-scenes" class="container-shop mt-10 max-w-4xl scroll-mt-24">
      <div class="rounded-2xl bg-[#1f1b16] p-8 text-[#e9e2d4] sm:p-10">
        <p class="text-xs font-medium tracking-[0.18em] text-[#a39a8b] uppercase">For developers</p>
        <h2 class="mt-2 text-3xl text-white">What happens behind the scenes</h2>
        <p class="mt-3 max-w-2xl text-sm leading-relaxed text-[#c9c0b0]">
          The store is a small Vue app and an Express server, and every step is in its public source. After you order,
          your order page shows these steps as they happened, under “Behind the scenes”.
        </p>
        <ol class="mt-8 space-y-6">
          <li v-for="(s, i) in flow" :key="i" class="grid grid-cols-[2rem_1fr] gap-3">
            <span class="grid size-7 place-items-center rounded-full bg-white/10 text-xs font-medium text-white">{{ i + 1 }}</span>
            <div>
              <p class="text-sm font-medium text-white">{{ s.who }}</p>
              <p class="mt-1 text-sm leading-relaxed text-[#c9c0b0]">{{ s.what }}</p>
              <a v-if="s.file" :href="src(s.file)" target="_blank" rel="noopener" class="mt-1.5 inline-flex items-center gap-1 font-mono text-xs text-[#b8a6f8] hover:underline">
                {{ s.file }} <ArrowUpRight class="size-3" />
              </a>
            </div>
          </li>
        </ol>
        <div class="mt-10 flex flex-wrap gap-3">
          <Button class="bg-white text-[#1f1b16] hover:bg-white/90" as-child>
            <a :href="config?.sourceUrl" target="_blank" rel="noopener">Read the source <ArrowUpRight class="size-4" /></a>
          </Button>
          <Button variant="outline" class="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white" as-child>
            <a :href="config?.docsUrl" target="_blank" rel="noopener">Integration guide <ArrowUpRight class="size-4" /></a>
          </Button>
        </div>
      </div>
    </section>

    <section class="container-shop mt-16 text-center">
      <Button size="lg" as-child><RouterLink to="/shop">Start shopping</RouterLink></Button>
    </section>
  </main>
</template>
