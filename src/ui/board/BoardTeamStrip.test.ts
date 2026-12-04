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

  it.each([
    ['Приз', ['team-1']],
    ['Выбыла', []],
  ] satisfies [string, string[]][])('Should show round score with snowball target before total with status %s', async (status, prizes) => {
    const wrapper = createWrapper('team-2', prizes);

    await wrapper.setProps({
      eliminatedTeamIds: ['team-1'],
      scores: { 'team-1': { total: 1700, round: 450 } },
      snowballTargetIds: ['team-1'],
    });

    const card = wrapper.get('[data-test="team-card"]');

    expect([
      card.classes().includes('board-team-strip__team--out'),
      card.get('.board-team-strip__status').text(),
      card.findAll('dt, dd').map((cell) => cell.text()),
    ]).toEqual([true, status, ['Раунд', '❄450', 'Общий', '1700']]);
  });

  it('Should show zero round points after the snowball', async () => {
    const wrapper = createWrapper('team-2', ['team-1']);

    await wrapper.setProps({ scores: { 'team-1': { total: 1700, round: 0 } } });

    expect(wrapper.get('[data-test="team-card"]').get('dd.board-team-strip__round').text()).toBe('0');
  });
});
