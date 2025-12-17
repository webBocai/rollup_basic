<template>
  <div>{{ num }}</div>
  <button @click="num++">+1</button>
</template>

<script lang="ts" setup>
import { ref } from 'vue';

const num = ref(0);
</script>

<style lang="less" scoped>
div {
  color: black;
  font-size: 60px;
}
</style>
