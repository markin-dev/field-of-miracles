<template>
  <div ref="root" class="board-screen" :class="{ 'board-screen--cursor-hidden': isCursorHidden }">
    <BoardStage>
      <div class="board-screen__scene">
        <!-- Украшения позади содержимого: небо, сугробы с ветками (кроме раунда), снег (спека 010) -->
        <BoardSky />
        <BoardWinterScene v-if="state.stage !== 'playing'" />
        <BoardSnow :count="state.stage === 'playing' ? ROUND_SNOWFLAKES : SPLASH_SNOWFLAKES" />

        <div class="board-screen__content" :class="{ 'board-screen__content--full': state.stage !== 'setup' }">
          <BoardRound
            v-if="state.stage === 'playing'"
            :state="state"
            :sound="sound"
            :class="{ 'board-screen__round--instant-wheel': isWheelEntryInstant }"
            :debug-settings="debugSettings.settings.value"
          />

          <BoardFinish v-else-if="state.stage === 'finished'" :state="state" :sound="sound" />

          <template v-else>
            <BoardTitle :class="{ 'board-screen__title': state.teams.length > 0 }" />
            <BoardTeams v-if="state.teams.length > 0" :teams="state.teams" />
          </template>
        </div>

        <div class="board-screen__garland">
          <Garland :count="GARLAND_BULBS" is-blinking />
        </div>

        <BoardWrongLetterNotice v-if="wrongLetterMessage" :message="wrongLetterMessage" />
      </div>
    </BoardStage>

    <!-- Служебные кнопки поверх сцены, в зал не показываются (спека 001, ревизия 2; спека 009, FR-8) -->
    <div v-if="!isFullscreen || !isSoundUnlocked" class="board-screen__tools">
      <button v-if="!isFullscreen" class="board-screen__tool" type="button" @click="enterFullscreen">На весь экран</button>

      <button v-if="!isSoundUnlocked" class="board-screen__tool" type="button" @click="sound.unlock">Включить звук</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useBoardSound } from '@/ui/composables/useBoardSound';
import { useDebugSettings } from '@/ui/composables/useDebugSettings';
import { useFullscreen } from '@/ui/composables/useFullscreen';
import { useGame } from '@/ui/composables/useGame';
import { useIdleCursor } from '@/ui/composables/useIdleCursor';
import { useWrongLetterNotice } from '@/ui/composables/useWrongLetterNotice';
import Garland from '@/ui/shared/Garland.vue';
import BoardFinish from './BoardFinish.vue';
import BoardRound from './BoardRound.vue';
import BoardStage from './BoardStage.vue';
import BoardTeams from './BoardTeams.vue';
import BoardTitle from './BoardTitle.vue';
import BoardWrongLetterNotice from './BoardWrongLetterNotice.vue';
import BoardSky from './decor/BoardSky.vue';
import BoardSnow from './decor/BoardSnow.vue';
import BoardWinterScene from './decor/BoardWinterScene.vue';

const CURSOR_IDLE_MS = 2000;

// Спека 010, Q2: в раунде снег реже, чтобы не отвлекал
const ROUND_SNOWFLAKES = 60;
const SPLASH_SNOWFLAKES = 120;
// Лампочка каждые 60 px сцены
const GARLAND_BULBS = 32;

const root = useTemplateRef<HTMLElement>('root');

// Табло только читает игру: dispatch здесь не используется (спека 002, FR-3)
const game = useGame();
const fullscreen = useFullscreen();
const idleCursor = useIdleCursor({ delayMs: CURSOR_IDLE_MS });
// Один звук на окно табло: раунд и итоги только решают, что сыграть (спека 009)
const sound = useBoardSound();
const { state } = game;
const debugSettings = useDebugSettings();

const wrongLetterNotice = useWrongLetterNotice({
  getState: () => state.value,
  getPreview: () => debugSettings.settings.value.wrongLetterPreview,
});

const { isFullscreen } = fullscreen;
const { isCursorHidden } = idleCursor;
const { message: wrongLetterMessage, isWheelEntryInstant } = wrongLetterNotice;
const isSoundUnlocked = sound.isUnlocked;

// Этот клик ведущий делает всегда — он же разрешает звук (спека 009, FR-7)
const enterFullscreen = (): void => {
  sound.unlock();

  if (root.value !== null) {
    fullscreen.enter(root.value);
  }
};

onMounted(() => {
  game.init();
  debugSettings.init();
  wrongLetterNotice.init();
  fullscreen.init();
  idleCursor.init();
  sound.init();
});

onBeforeUnmount(() => {
  wrongLetterNotice.destroy();
  debugSettings.destroy();
  game.destroy();
  fullscreen.destroy();
  idleCursor.destroy();
  sound.destroy();
});
</script>

<style scoped>
.board-screen {
  position: fixed;
  inset: 0;
  user-select: none;
}

.board-screen--cursor-hidden {
  cursor: none;
}

.board-screen__scene {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--night-900);
}

/* Содержимое — над украшениями */
.board-screen__content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 40px 80px;
}

/* Раунд и итоги сами раскладывают всю сцену (BoardRound, BoardFinish) */
.board-screen__content--full {
  padding: 0;
}

.board-screen__round--instant-wheel {
  --wheel-entry-duration: 0s;
}

/* Гирлянда по верхнему краю — на всех экранах (спека 010, FR-3) */
.board-screen__garland {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
}

/* Заставка: табличка уже в блоке названия; отступ — под её опущенный левый край и воздух до карточек команд */
.board-screen__title {
  margin-bottom: 160px;
}

/* Размер в пикселях окна, а не сцены: кнопки не масштабируются вместе с табло */
.board-screen__tools {
  position: fixed;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  display: flex;
  gap: 8px;
}

.board-screen__tool {
  padding: 8px 14px;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  color: #f4f6fb;
  cursor: pointer;
  background: rgba(20, 34, 72, 0.85);
  border: 1px solid rgba(255, 215, 94, 0.6);
  border-radius: 8px;
  opacity: 0.75;
}

.board-screen__tool:hover {
  opacity: 1;
}

/* Курсор спрятан — кнопки тоже не мешают, пока мышь не шевельнулась */
.board-screen--cursor-hidden .board-screen__tool {
  opacity: 0;
}
</style>
