// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState } from '@/game/createInitialState';
import type { DebugSettings } from '@/ui/composables/useDebugSettings';
import DebugPanel from './DebugPanel.vue';

const createWrapper = (update: (changes: Partial<DebugSettings>) => void): ReturnType<typeof mount> =>
  mount(DebugPanel, {
    props: {
      state: createInitialState(),
      isMuted: false,
      settings: { isFast: false, isWheelShown: false, wrongLetterPreview: { id: 1, index: 1 } },
      update,
      ask: vi.fn(),
      dispatch: vi.fn(),
      requestPreview: vi.fn(),
    },
  });

afterEach(() => vi.clearAllMocks());

describe('DebugPanel', () => {
  it('Should wait for confirmation before previewing the selected message', async () => {
    const update = vi.fn();
    const wrapper = createWrapper(update);

    await wrapper.get('select').setValue('1');

    expect(update).not.toHaveBeenCalled();
  });

  it('Should send a new preview id for the same message before game start', async () => {
    const update = vi.fn();
    const wrapper = createWrapper(update);

    await wrapper.get('select').setValue('1');
    await wrapper.get('[data-test="preview-wrong-letter"]').trigger('click');

    expect(update).toHaveBeenCalledWith({ wrongLetterPreview: { id: 2, index: 1 } });
  });
});
