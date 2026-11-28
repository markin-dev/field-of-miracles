<template>
  <div class="board-stage">
    <div class="board-stage__scene" :style="sceneStyle">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { useWindowSize } from '@/ui/composables/useWindowSize';
import { getStageFit } from './getStageFit';
import { STAGE_HEIGHT, STAGE_WIDTH } from './stage';

const { width, height, init, destroy } = useWindowSize();

const sceneStyle = computed(() => {
  const { scale, offsetX, offsetY } = getStageFit({
    viewportWidth: width.value,
    viewportHeight: height.value,
    stageWidth: STAGE_WIDTH,
    stageHeight: STAGE_HEIGHT,
  });

  return {
    width: `${STAGE_WIDTH}px`,
    height: `${STAGE_HEIGHT}px`,
    transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
  };
});

onMounted(init);
onBeforeUnmount(destroy);
</script>

<style scoped>
.board-stage {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #050a1a;
}

/* Без will-change: с ним текст растрируется один раз и мылится при масштабе */
.board-stage__scene {
  position: absolute;
  top: 0;
  left: 0;
  overflow: hidden;
  transform-origin: 0 0;
}
</style>
