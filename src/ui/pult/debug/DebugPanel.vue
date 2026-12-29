<template>
  <details class="debug-panel">
    <summary class="debug-panel__summary">Отладка</summary>

    <section class="debug-panel__section">
      <h3 class="debug-panel__title">Барабан</h3>

      <div class="debug-panel__row">
        <button class="debug-panel__button" type="button" @click="update({ isWheelShown: !settings.isWheelShown })">
          {{ settings.isWheelShown ? 'Скрыть барабан' : 'Показать барабан' }}
        </button>

        <label class="debug-panel__toggle">
          <input type="checkbox" :checked="settings.isFast" @change="update({ isFast: !settings.isFast })" />
          Барабан ×{{ DEBUG_SPEED }}
        </label>
      </div>

      <!-- Вращение, которое остановится на выбранном секторе (спека 007, FR-5) -->
      <div class="debug-panel__row">
        <button
          v-for="sector in sectors"
          :key="sector.index"
          class="debug-panel__button debug-panel__button--small"
          type="button"
          data-test="debug-sector"
          :disabled="!canSpin"
          @click="dispatch({ type: 'spinWheel', random: createSectorSpinRandom(sector.index) })"
        >
          {{ sector.label }}
        </button>
      </div>
    </section>

    <section class="debug-panel__section">
      <h3 class="debug-panel__title">Неправильная буква</h3>

      <div class="debug-panel__row">
        <select v-model="messageIndex" class="debug-panel__message" aria-label="Надпись при неправильной букве">
          <option v-for="(message, index) in GAME_CONFIG.wrongLetterMessages" :key="index" :value="index">
            {{ message }}
          </option>
        </select>

        <PultButton size="sm" data-test="preview-wrong-letter" @click="previewMessage">
          Показать на табло
        </PultButton>
      </div>
    </section>

    <section class="debug-panel__section">
      <h3 class="debug-panel__title">Быстрый старт</h3>

      <div class="debug-panel__row">
        <button
          v-for="count in SHORT_TEAM_COUNTS"
          :key="count"
          class="debug-panel__button"
          type="button"
          @click="quickStart(SHORT_DEBUG_TEAMS.slice(0, count))"
        >
          {{ count }} команды
        </button>

        <PultButton class="debug-panel__button" size="sm" @click="quickStart(MAX_LENGTH_DEBUG_TEAMS)">
          5 команд с названиями по {{ GAME_CONFIG.maxTeamNameLength }} символов
        </PultButton>

        <button class="debug-panel__button" type="button" @click="quickStart(LONG_DEBUG_TEAMS)">6 команд с длинными названиями</button>
      </div>
    </section>

    <section class="debug-panel__section">
      <h3 class="debug-panel__title">Звуки</h3>

      <div class="debug-panel__row">
        <button
          v-for="(label, sound) in SOUND_LABELS"
          :key="sound"
          class="debug-panel__button debug-panel__button--small"
          type="button"
          data-test="debug-sound"
          :disabled="isMuted"
          @click="requestPreview(sound)"
        >
          {{ label }}
        </button>
      </div>
    </section>

    <template v-if="round !== null">
      <section class="debug-panel__section">
        <h3 class="debug-panel__title">Раунд</h3>

        <div class="debug-panel__row">
          <button class="debug-panel__button" type="button" @click="dispatch({ type: 'debugSetQuestion', questionIndex: longestQuestionIndex })">
            Самый длинный ответ
          </button>

          <button class="debug-panel__button" type="button" :disabled="isLastRound" @click="dispatch({ type: 'debugMakeLastRound' })">
            Сделать раунд последним
          </button>

          <button class="debug-panel__button" type="button" @click="dispatch({ type: 'debugOpenAllButOne', roll: Math.random() })">
            Все буквы, кроме одной
          </button>

          <!-- Сразу к экрану итогов (спека 007, FR-12a) -->
          <button class="debug-panel__button" type="button" @click="dispatch({ type: 'debugFinishGame' })">К итогам</button>
        </div>

        <div class="debug-panel__row">
          <button
            v-for="question in questions"
            :key="question.index"
            class="debug-panel__button debug-panel__button--small"
            :class="{ 'debug-panel__button--current': question.index === round.questionIndex }"
            type="button"
            @click="dispatch({ type: 'debugSetQuestion', questionIndex: question.index })"
          >
            {{ question.answer }} ({{ question.letterCount }})
          </button>
        </div>
      </section>

      <section class="debug-panel__section">
        <h3 class="debug-panel__title">Ход и очки</h3>

        <ul class="debug-panel__teams">
          <li v-for="team in state.teams" :key="team.id" class="debug-panel__team">
            <button
              class="debug-panel__button debug-panel__button--small"
              :class="{ 'debug-panel__button--current': team.id === round.currentTeamId }"
              type="button"
              :disabled="round.eliminatedTeamIds.includes(team.id)"
              @click="dispatch({ type: 'debugSetTurn', teamId: team.id })"
            >
              Ход: {{ team.name }}
            </button>

            <label class="debug-panel__field">
              общий
              <input
                class="debug-panel__input"
                type="number"
                min="0"
                :value="state.scores[team.id]?.total ?? 0"
                @change="setScore({ teamId: team.id, field: 'total', event: $event })"
              />
            </label>

            <label class="debug-panel__field">
              раунд
              <input
                class="debug-panel__input"
                type="number"
                min="0"
                :value="state.scores[team.id]?.round ?? 0"
                @change="setScore({ teamId: team.id, field: 'round', event: $event })"
              />
            </label>
          </li>
        </ul>
      </section>
    </template>
  </details>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { GAME_CONFIG } from '@/game/config';
import { ALPHABET } from '@/game/round/alphabet';
import { countLetterCells } from '@/game/round/countLetterCells';
import type { GameAction, GameState, TeamScore } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';
import type { PreviewSound } from '@/platform/audio/types';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import { DEBUG_SPEED, type DebugSettings } from '@/ui/composables/useDebugSettings';
import { createRoundRandom } from '@/ui/shared/createRoundRandom';
import { createSectorSpinRandom } from '@/ui/shared/createSectorSpinRandom';
import { getSectorLabel } from '@/ui/shared/sectorView';
import PultButton from '@/ui/pult/PultButton.vue';
import { LONG_DEBUG_TEAMS, MAX_LENGTH_DEBUG_TEAMS, SHORT_DEBUG_TEAMS, SHORT_TEAM_COUNTS } from './debugTeams';

const props = withDefaults(defineProps<{
  state: GameState;
  dispatch: (action: GameAction) => void;
  ask: (request: ConfirmRequest) => Promise<boolean>;
  settings: DebugSettings;
  update: (changes: Partial<DebugSettings>) => void;
  isMuted: boolean;
  requestPreview: (sound: PreviewSound) => void;
}>(), { isMuted: false });

const messageIndex = ref(0);

const previewMessage = (): void => {
  const id = (props.settings.wrongLetterPreview?.id ?? 0) + 1;
  props.update({ wrongLetterPreview: { id, index: messageIndex.value } });
};

const SOUND_LABELS: Record<PreviewSound, string> = {
  crackle: 'Треск барабана',
  bell: 'Три клетки',
  miss: 'Промах',
  bankrupt: 'Банкрот',
  magic: 'Особый сектор',
  whoosh: 'Снежок',
  jingle: 'Слово отгадано',
  place: 'Открыто место',
  winner: 'Победитель',
};

const sectors = WHEEL_SECTORS.map((sector, index) => ({ index, label: getSectorLabel(sector) }));

const round = computed(() => (props.state.stage === 'playing' ? props.state.round : null));
const canSpin = computed(() => round.value !== null && round.value.outcome === null && round.value.phase === 'spin');
const isLastRound = computed(() => props.state.currentRound >= props.state.roundCount);

// Длина ответа — число клеток с буквами: столько и показывает табло
const questions = computed(() =>
  props.state.questionSet.questions.map(({ answer }, index) => ({
    index,
    answer,
    letterCount: ALPHABET.reduce((sum, letter) => sum + countLetterCells({ answer, letter }), 0),
  })),
);

// -1, если вопросов нет: такое действие игра просто не примет
const longestQuestionIndex = computed(() =>
  questions.value.reduce<{ index: number; letterCount: number }>(
    (longest, question) => (question.letterCount > longest.letterCount ? question : longest),
    { index: -1, letterCount: -1 },
  ).index,
);

// Поверх идущей игры — подтверждение, как у любого разрушительного действия (AGENTS.md)
const quickStart = async (teamNames: string[]): Promise<void> => {
  const isConfirmed =
    props.state.stage === 'setup' ||
    (await props.ask({ message: 'Текущая игра будет заменена новой с готовыми командами.', confirmLabel: 'Да, быстрый старт' }));

  if (isConfirmed) {
    props.dispatch({ type: 'debugQuickStart', teamNames, random: createRoundRandom() });
  }
};

type ScoreChange = {
  teamId: string;
  field: keyof TeamScore;
  event: Event;
};

const setScore = ({ teamId, field, event }: ScoreChange): void => {
  const score = props.state.scores[teamId] ?? { total: 0, round: 0 };
  const value = event.target instanceof HTMLInputElement ? Number(event.target.value) : Number.NaN;

  props.dispatch({ type: 'debugSetScore', teamId, score: { ...score, [field]: value } });
};
</script>

<style scoped>
/* Служебная панель разработчика — только по метке ?debug (спека 007, FR-1, FR-2) */
.debug-panel {
  max-width: 1000px;
  padding: 12px 20px;
  background: rgba(255, 215, 94, 0.06);
  border: 2px dashed rgba(255, 215, 94, 0.5);
  border-radius: 16px;
}

.debug-panel__summary {
  font-size: 18px;
  font-weight: 700;
  color: var(--gold);
  cursor: pointer;
}

.debug-panel__section {
  margin-top: 16px;
}

.debug-panel__title {
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.debug-panel__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.debug-panel__message {
  max-width: 100%;
  padding: 8px;
  font: inherit;
  color: var(--text);
  background: var(--night-400);
  border: 1px solid var(--text-muted);
  border-radius: 8px;
}

.debug-panel__button {
  padding: 8px 14px;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  cursor: pointer;
  background: var(--night-400);
  border: none;
  border-radius: 8px;
}

.debug-panel__button:disabled {
  cursor: default;
  opacity: 0.4;
}

.debug-panel__button--small {
  padding: 6px 10px;
  font-size: 13px;
}

.debug-panel__button--current {
  color: #1a1200;
  background: var(--gold);
}

.debug-panel__toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
}

.debug-panel__teams {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.debug-panel__team {
  display: flex;
  align-items: center;
  gap: 12px;
}

.debug-panel__field {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--text-muted);
}

.debug-panel__input {
  width: 90px;
  padding: 4px 8px;
  font: inherit;
  font-size: 14px;
  color: var(--text);
  background: var(--night-700);
  border: 1px solid var(--night-500);
  border-radius: 6px;
}
</style>
