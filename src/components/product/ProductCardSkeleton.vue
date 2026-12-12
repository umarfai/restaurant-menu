<script setup lang="ts">
import Skeleton from "@/components/ui/Skeleton.vue";
import Card from "@/components/ui/Card.vue";
</script>

<template>
  <Card class="overflow-hidden">
    <Skeleton class="aspect-square w-full" />
    <div class="p-4 space-y-3">
      <Skeleton class="h-4 w-3/4" />
      <Skeleton class="h-3 w-1/4" />
      <Skeleton class="h-5 w-1/3" />
      <div class="flex justify-between items-center pt-2">
        <Skeleton class="h-6 w-24" />
        <Skeleton class="h-8 w-24 rounded-md" />
      </div>
    </div>
  </Card>
</template>
