// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Team } from '@/game/types';
import BoardTeamStrip from './BoardTeamStrip.vue';

const FAKE_TEAMS: Team[] = [
  { id: 'team-1', name: 'Ёлочки' },
  { id: 'team-2', name: 'Шишки' },
];

const createWrapper = (currentTeamId: string, prizeTeamIds: string[] = []): ReturnType<typeof mount> =>
  mount(BoardTeamStrip, {
    props: { teams: FAKE_TEAMS, currentTeamId, prizeTeamIds },
  });

const getCurrentFlags = (wrapper: ReturnType<typeof mount>): boolean[] =>
  wrapper.findAll('[data-test="team-card"]').map((card) => card.classes().includes('board-team-strip__team--current'));

afterEach(() => vi.clearAllMocks());

describe('BoardTeamStrip', () => {
  it('Should highlight the current team', () => {
    const wrapper = createWrapper('team-2');

    expect(getCurrentFlags(wrapper)).toEqual([false, true]);
  });

  it('Should move the highlight when the turn passes', async () => {
    const wrapper = createWrapper('team-1');

    await wrapper.setProps({ currentTeamId: 'team-2' });

    expect(getCurrentFlags(wrapper)).toEqual([false, true]);
  });

  it('Should show prize instead of round points for team with prize', () => {
    const wrapper = createWrapper('team-2', ['team-1']);
    const hasPrize = wrapper.findAll('[data-test="team-card"]').map((card) => card.find('[data-test="team-prize"]').exists());

    expect(hasPrize).toEqual([true, false]);
  });
});
