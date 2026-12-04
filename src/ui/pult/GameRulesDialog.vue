<template>
  <dialog
    ref="dialog"
    class="rules-dialog"
    aria-labelledby="rules-dialog-title"
    closedby="any"
    @close="emit('close')"
    @keydown.space.stop
    @keyup.space.stop
  >
    <div class="rules-dialog__layout">
      <header class="rules-dialog__header">
        <h2 id="rules-dialog-title">Правила игры</h2>
        <PultButton icon="close" size="sm" autofocus @click="dialog?.close()">Закрыть</PultButton>
      </header>

      <div class="rules-dialog__body" tabindex="0">
        <section>
          <h3>Ход команды</h3>
          <p>Команды по очереди крутят барабан и выполняют правило выпавшего сектора.</p>
          <p>
            Угаданная буква открывается во всех клетках, и команда крутит снова. Промах передаёт ход. Е и Ё считаются одной буквой.
          </p>
          <p>
            Вместо буквы или номера клетки можно назвать ответ целиком. Ошибка — команда выбывает до конца раунда.
          </p>
        </section>

        <section>
          <h3>Сектора барабана</h3>
          <dl class="rules-dialog__sectors">
            <div class="rules-dialog__sector">
              <dt>Очки</dt>
              <dd>Назовите букву. За каждую открытую клетку получите номинал сектора.</dd>
            </div>
            <div class="rules-dialog__sector">
              <dt>×2</dt>
              <dd>
                Угадайте букву, чтобы удвоить очки раунда. Если их было 0, получите
                <strong>{{ GAME_CONFIG.doubleMinimum }} очков</strong>.
              </dd>
            </div>
            <div class="rules-dialog__sector">
              <dt>Плюс</dt>
              <dd>
                Выберите закрытую клетку. Откроются все такие буквы, по
                <strong>{{ GAME_CONFIG.plusLetterValue }} очков за клетку</strong>.
              </dd>
            </div>
            <div class="rules-dialog__sector">
              <dt>Приз</dt>
              <dd>
                Заберите приз и выйдите из раунда с набранными очками или сыграйте букву за
                <strong>{{ GAME_CONFIG.prizeLetterValue }} очков за клетку</strong>.
              </dd>
            </div>
            <div class="rules-dialog__sector">
              <dt>Снежок</dt>
              <dd>
                Заберите у соперника до <strong>{{ GAME_CONFIG.snowballAmount }} очков раунда</strong> и крутите снова.
                Бросать не в кого — сыграйте букву за <strong>{{ GAME_CONFIG.snowballLetterValue }} очков за клетку</strong>.
              </dd>
            </div>
            <div class="rules-dialog__sector">
              <dt>Банкрот</dt>
              <dd>Очки текущего раунда сгорают, ход переходит.</dd>
            </div>
            <div class="rules-dialog__sector">
              <dt>Ноль</dt>
              <dd>Ход переходит, очки сохраняются.</dd>
            </div>
          </dl>
        </section>

        <section>
          <h3>Итоги</h3>
          <p>
            Угадали слово целиком — сектор срабатывает один раз, затем команда получает
            <strong>бонус {{ GAME_CONFIG.wordBonus }} очков</strong>. За последнюю открытую букву полагается тот же бонус.
            Если все команды выбыли, раунд заканчивается.
          </p>
          <p>После каждого раунда заработанные очки идут в общий счёт. Побеждают команды с наибольшим общим счётом.</p>
        </section>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { GAME_CONFIG } from '@/game/config';
import PultButton from './PultButton.vue';

const emit = defineEmits<{ close: [] }>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');

onMounted(() => dialog.value?.showModal());
</script>

<style scoped>
.rules-dialog {
  --rules-dialog-max-height: calc(100dvh - 2rem);
  --rules-dialog-padding: clamp(16px, 4vw, 28px);

  inline-size: min(51rem, calc(100% - 2rem));
  max-block-size: var(--rules-dialog-max-height);
  padding: 0;
  overflow: hidden;
  color: var(--text);
  background: var(--night-700);
  border: 1px solid var(--night-400);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgb(3 8 20 / 55%);
}

.rules-dialog::backdrop {
  background: rgb(3 8 20 / 70%);
}

.rules-dialog__layout {
  display: flex;
  flex-direction: column;
  max-block-size: calc(var(--rules-dialog-max-height) - 2px);
}

.rules-dialog__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding: 16px var(--rules-dialog-padding);
  border-bottom: 1px solid var(--night-500);
}

.rules-dialog h2 {
  margin: 0;
  font-size: clamp(20px, 5vw, 24px);
}

.rules-dialog__body {
  display: grid;
  gap: 16px;
  padding: 16px var(--rules-dialog-padding) 20px;
  overflow-y: auto;
  overscroll-behavior: contain;
  font-size: 16px;
  line-height: 1.5;
}

.rules-dialog__body:focus-visible {
  outline: 2px solid var(--ice);
  outline-offset: -2px;
}

.rules-dialog h3 {
  margin: 0 0 8px;
  color: var(--gold-light);
  font-size: 18px;
}

.rules-dialog p,
.rules-dialog dl,
.rules-dialog dd {
  margin: 0;
}

.rules-dialog p + p {
  margin-top: 6px;
}

.rules-dialog__sector {
  display: grid;
  grid-template-columns: 6.25rem 1fr;
  align-items: baseline;
  gap: 2px 12px;
  padding: 6px 0;
  border-top: 1px solid var(--night-500);
}

.rules-dialog dt {
  color: var(--ice-light);
  font-weight: 700;
}

@media (max-width: 480px) {
  .rules-dialog__sector {
    grid-template-columns: 1fr;
  }
}
</style>
