import { shallowRef, type Ref } from 'vue';

export type ConfirmRequest = {
  message: string;
  confirmLabel: string;
};

type UseConfirm = {
  request: Ref<ConfirmRequest | null>;
  ask: (request: ConfirmRequest) => Promise<boolean>;
  confirm: () => void;
  cancel: () => void;
};

export const useConfirm = (): UseConfirm => {
  const request = shallowRef<ConfirmRequest | null>(null);
  const pending: { resolve: ((isConfirmed: boolean) => void) | null } = { resolve: null };

  const settle = (isConfirmed: boolean): void => {
    pending.resolve?.(isConfirmed);
    pending.resolve = null;
    request.value = null;
  };

  const ask = (nextRequest: ConfirmRequest): Promise<boolean> => {
    // Новый вопрос отменяет прежний, а не теряет его ответ
    settle(false);
    request.value = nextRequest;

    return new Promise((resolve) => {
      pending.resolve = resolve;
    });
  };

  return { request, ask, confirm: () => settle(true), cancel: () => settle(false) };
};
