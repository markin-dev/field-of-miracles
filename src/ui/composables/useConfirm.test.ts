import { afterEach, describe, expect, it, vi } from 'vitest';
import { useConfirm, type ConfirmRequest } from './useConfirm';

const FAKE_REQUEST: ConfirmRequest = {
  message: 'Удалить команду «Ёлочки»?',
  confirmLabel: 'Да, удалить',
};

afterEach(() => vi.clearAllMocks());

describe('useConfirm', () => {
  describe('ask', () => {
    it('Should show request', () => {
      const { request, ask } = useConfirm();

      void ask(FAKE_REQUEST);

      expect(request.value).toEqual(FAKE_REQUEST);
    });

    it('Should resolve previous request as cancelled when asked again', async () => {
      const { ask } = useConfirm();
      const previous = ask(FAKE_REQUEST);

      void ask({ ...FAKE_REQUEST, message: 'Начать новую игру?' });

      expect(await previous).toBe(false);
    });
  });

  describe('confirm', () => {
    it('Should resolve request as confirmed', async () => {
      const { ask, confirm } = useConfirm();
      const answer = ask(FAKE_REQUEST);

      confirm();

      expect(await answer).toBe(true);
    });

    it('Should hide request', () => {
      const { request, ask, confirm } = useConfirm();

      void ask(FAKE_REQUEST);
      confirm();

      expect(request.value).toBeNull();
    });
  });

  describe('cancel', () => {
    it('Should resolve request as cancelled', async () => {
      const { ask, cancel } = useConfirm();
      const answer = ask(FAKE_REQUEST);

      cancel();

      expect(await answer).toBe(false);
    });

    it('Should hide request', () => {
      const { request, ask, cancel } = useConfirm();

      void ask(FAKE_REQUEST);
      cancel();

      expect(request.value).toBeNull();
    });
  });
});
