<template>
  <MainLayout>
    <div>Welcome, {{ authStore.userInfo?.userName }}</div>
  </MainLayout>
</template>

<script setup lang="ts">
import MainLayout from '@/layouts/MainLayout.vue'
import { useAuthStore } from '@/stores/modules/auth'

const authStore = useAuthStore()
</script>
