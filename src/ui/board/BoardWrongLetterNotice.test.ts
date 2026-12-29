// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAME_CONFIG } from '@/game/config';
import BoardWrongLetterNotice from './BoardWrongLetterNotice.vue';

const createWrapper = (message?: string): ReturnType<typeof mount> => mount(BoardWrongLetterNotice, { props: { message } });

afterEach(() => vi.clearAllMocks());

describe('BoardWrongLetterNotice', () => {
  it.each(GAME_CONFIG.wrongLetterMessages)('Should keep the full message in one paragraph: %s', (message) => {
    const wrapper = createWrapper(message);

    expect([wrapper.attributes('aria-label'), wrapper.get('p').text()]).toEqual([message, message]);
  });
});
