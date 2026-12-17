<script setup lang="ts">
import { ShieldCheck } from 'lucide-vue-next'

import { RouterLink } from 'vue-router'
</script>

<template>
  <footer class="bg-[#16092b] text-[#f2edfb]">
    <div class="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2">
      <div>
        <p class="flex items-center gap-2.5">
          <img src="/shop-mark-white.svg" alt="Meridian Supply Co." class="size-8" />
          <span class="text-lg font-light tracking-tight">Meridian Supply Co.</span>
        </p>
        <p class="mt-3 max-w-sm text-sm text-[#a99cc4]">
          Desk gear built properly and shipped fast. Pay by card or with Obsidian Pay at checkout —
          your card details go straight to the payment processor, never to us.
        </p>
      </div>
      <div class="text-sm text-[#a99cc4]">
        <p class="flex items-center gap-2 font-semibold text-[#f2edfb]"><ShieldCheck class="size-4" /> Secure checkout</p>
        <ul class="mt-3 space-y-2">
          <li><RouterLink class="hover:text-[#f2edfb] hover:underline" to="/">Shop</RouterLink></li>
          <li><RouterLink class="hover:text-[#f2edfb] hover:underline" to="/cart">Your cart</RouterLink></li>
          <li><RouterLink class="hover:text-[#f2edfb] hover:underline" to="/checkout">Checkout</RouterLink></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-[#382658] py-4 text-center font-mono text-[11px] tracking-widest text-[#a99cc4] uppercase">
      © 2026 Meridian Supply Co. · Payments by Obsidian Pay
    </div>
  </footer>
</template>
