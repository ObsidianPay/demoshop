import { createRouter, createWebHistory } from 'vue-router'

import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, _from, saved) => saved || (to.hash ? { el: to.hash, top: 80 } : { top: 0 }),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/shop', name: 'shop', component: () => import('@/views/ShopView.vue') },
    { path: '/products/:slug', name: 'product', component: () => import('@/views/ProductView.vue') },
    { path: '/cart', name: 'cart', component: () => import('@/views/CartView.vue') },
    { path: '/checkout', name: 'checkout', component: () => import('@/views/CheckoutView.vue'), meta: { focused: true } },
    // Where Obsidian Pay sends the customer back to.
    { path: '/checkout/return', name: 'checkout-return', component: () => import('@/views/ReturnView.vue'), meta: { focused: true } },
    { path: '/orders/:orderNumber', name: 'order', component: () => import('@/views/OrderView.vue') },
    { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue') },
    { path: '/admin', name: 'admin', component: () => import('@/views/AdminView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
})

router.afterEach((to) => {
  if (!['product', 'order', 'about', 'admin', 'checkout-return'].includes(String(to.name))) {
    document.title = 'Meridian Supply Co. · Desk gear, built properly'
  }
})

export default router
