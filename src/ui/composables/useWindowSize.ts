import { ref, type Ref } from 'vue';

type UseWindowSize = {
  width: Ref<number>;
  height: Ref<number>;
  init: () => void;
  destroy: () => void;
};

export const useWindowSize = (): UseWindowSize => {
  const width = ref(window.innerWidth);
  const height = ref(window.innerHeight);

  const update = (): void => {
    width.value = window.innerWidth;
    height.value = window.innerHeight;
  };

  const init = (): void => {
    update();
    window.addEventListener('resize', update);
  };

  const destroy = (): void => window.removeEventListener('resize', update);

  return { width, height, init, destroy };
};
