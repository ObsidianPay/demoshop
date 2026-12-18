<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { Button } from '@/components/ui/button'
</script>

<template>
  <main class="container-shop py-24 text-center">
    <p class="eyebrow">404</p>
    <h1 class="mt-3 text-4xl">This page has wandered off</h1>
    <p class="mt-3 text-muted-foreground">The link may be old, or mistyped.</p>
    <Button class="mt-8" as-child><RouterLink to="/">Back to the shop</RouterLink></Button>
  </main>
</template>
