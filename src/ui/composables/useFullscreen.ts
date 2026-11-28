import { ref, type Ref } from 'vue';
import { enterFullscreen } from '@/platform/screen/enterFullscreen';
import { subscribeFullscreen } from '@/platform/screen/subscribeFullscreen';

type UseFullscreen = {
  isFullscreen: Ref<boolean>;
  enter: (element: HTMLElement) => void;
  init: () => void;
  destroy: () => void;
};

export const useFullscreen = (): UseFullscreen => {
  const isFullscreen = ref(false);
  const subscription: { unsubscribe: (() => void) | null } = { unsubscribe: null };

  const enter = (element: HTMLElement): void => {
    void enterFullscreen(element);
  };

  const init = (): void => {
    subscription.unsubscribe = subscribeFullscreen((value) => {
      isFullscreen.value = value;
    });
  };

  const destroy = (): void => {
    subscription.unsubscribe?.();
    subscription.unsubscribe = null;
  };

  return { isFullscreen, enter, init, destroy };
};
