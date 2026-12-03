<template>
  <div class="board-finish">
    <BoardFireworks v-if="isWinnerRevealed" />

    <BoardTitle class="board-finish__title" is-compact />

    <ol class="board-finish__list">
      <li
        v-for="row in rows"
        :key="row.teamId"
        class="board-finish__row"
        :class="{ 'board-finish__row--winner': row.isRevealed && row.place === 1 }"
        data-test="finish-row"
      >
        <span class="board-finish__place">{{ row.place }}</span>

        <!-- Без appear: после перезагрузки табло открытые места показываются сразу (спека 008, FR-6) -->
        <Transition name="board-finish-reveal">
          <span v-if="row.isRevealed" class="board-finish__team">
            <FitText
              class="board-finish__name"
              :text="row.name"
              :max-size="NAME_MAX_SIZE"
              :min-size="NAME_MIN_SIZE"
              :max-lines="1"
              :line-height="1.1"
            />
            <span class="board-finish__total">{{ row.total }}</span>
          </span>
        </Transition>
      </li>
    </ol>

    <BoardConfetti v-if="isWinnerRevealed" is-repeating />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';
import { getPlaceGroups, isPlaceRevealed } from '@/game/finish/getPlaceGroups';
import { getStandings } from '@/game/finish/getStandings';
import type { GameState } from '@/game/types';
import type { BoardSound } from '@/ui/composables/useBoardSound';
import FitText from '@/ui/shared/FitText.vue';
import BoardTitle from './BoardTitle.vue';
import BoardConfetti from './decor/BoardConfetti.vue';
import BoardFireworks from './decor/BoardFireworks.vue';
import { getFinishSound } from './getFinishSound';
import { isWinnerSoundCancelled } from './isWinnerSoundCancelled';

// Названия — 54 px, а если не помещаются, меньше, но не мельче 36 px (спека 008, NFR-1)
const NAME_MAX_SIZE = 54;
const NAME_MIN_SIZE = 36;

const props = defineProps<{
  state: GameState;
  sound: BoardSound;
}>();

const groups = computed(() => getPlaceGroups(getStandings({ teams: props.state.teams, scores: props.state.scores })));

const rows = computed(() =>
  groups.value.flatMap(({ place, standings }, groupIndex) =>
    standings.map(({ teamId, total }) => ({
      teamId,
      place,
      total,
      name: props.state.teams.find(({ id }) => id === teamId)?.name ?? '',
      isRevealed: isPlaceRevealed({
        groupIndex,
        groupCount: groups.value.length,
        revealedPlaceCount: props.state.revealedPlaceCount,
      }),
    })),
  ),
);

// Победителя видно по золотой «дышащей» строке — без отдельной надписи (спека 008, ревизия 2)
const winners = computed(() => rows.value.filter(({ place }) => place === 1));
const isWinnerRevealed = computed(() => winners.value.length > 0 && winners.value.every(({ isRevealed }) => isRevealed));

// Овация звучит вместе с салютом и гаснет при отмене (спека 009, FR-15).
watch(
  () => props.state,
  (next, previous) => {
    const change = { previous, next, groupCount: groups.value.length };
    const sound = getFinishSound(change);

    if (isWinnerSoundCancelled(change)) {
      props.sound.stopSound('winner');
    }

    if (sound !== null) {
      props.sound.play([{ name: sound, delayMs: 0 }]);
    }
  },
);

onBeforeUnmount(() => props.sound.stopSound('winner'));
</script>

<style scoped>
/* Итоги (спека 008, FR-3): логотип и список мест сверху вниз. Сверху — место под гирлянду */
.board-finish {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 56px 160px 40px;
}

.board-finish__list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  margin: 72px 0 0;
  padding: 0;
  list-style: none;
}

.board-finish__row {
  display: flex;
  align-items: center;
  gap: 32px;
  height: 100px;
  padding: 0 32px;
  color: #fff7e0;
  background-color: rgba(38, 86, 176, 0.6);
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 45%);
  border: 3px solid rgba(255, 215, 94, 0.55);
  border-radius: 20px;
}

/* Победитель — золотой и мягко «дышит» (спека 008, Q3) */
.board-finish__row--winner {
  color: #1a1200;
  background-color: var(--gold);
  border-color: var(--gold-light);
  box-shadow: 0 0 48px 8px rgba(255, 215, 94, 0.6);
  animation: board-finish-breathe 2.4s ease-in-out infinite;
}

.board-finish__place {
  flex-shrink: 0;
  width: 80px;
  font-size: 64px;
  font-weight: 900;
  text-align: center;
}

.board-finish__team {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 32px;
  min-width: 0;
}

.board-finish__name {
  flex: 1;
  min-width: 0;
  font-weight: 700;
}

.board-finish__total {
  flex-shrink: 0;
  font-size: 64px;
  font-weight: 900;
}

.board-finish-reveal-enter-active {
  transition:
    opacity 0.6s ease-out,
    transform 0.6s ease-out;
}

.board-finish-reveal-enter-from {
  opacity: 0;
  transform: translateY(24px) scale(0.96);
}

@keyframes board-finish-breathe {
  0%,
  100% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.02);
  }
}
</style>
