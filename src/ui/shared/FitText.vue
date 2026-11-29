<template>
  <span ref="element" class="fit-text" :style="{ lineHeight }">{{ text }}</span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useFitText } from '@/ui/composables/useFitText';

const props = defineProps<{
  text: string;
  maxSize: number;
  minSize: number;
  maxLines: number;
  lineHeight: number;
}>();

const element = useTemplateRef<HTMLElement>('element');

const fitText = useFitText({
  getElement: () => element.value,
  getText: () => props.text,
  maxSize: props.maxSize,
  minSize: props.minSize,
  maxLines: props.maxLines,
  lineHeight: props.lineHeight,
});

onMounted(fitText.init);
onBeforeUnmount(fitText.destroy);
</script>

<style scoped>
/* Во всю ширину родителя: по ней и подбирается размер. Слова не рвутся — перенос между словами и после дефиса */
.fit-text {
  display: block;
  width: 100%;
  overflow-wrap: normal;
  word-break: normal;
}
</style>
