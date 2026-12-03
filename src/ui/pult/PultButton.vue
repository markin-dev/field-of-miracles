<template>
  <button
    ref="button"
    class="pult-button"
    :class="[`pult-button--${variant}`, `pult-button--${size}`, { 'pult-button--block': block }]"
    :type="type"
    :disabled="disabled"
  >
    <svg
      v-if="icon !== undefined"
      class="pult-button__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path :d="ICON_PATHS[icon]" />
    </svg>

    <span class="pult-button__label"><slot /></span>
  </button>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

const ICON_PATHS = {
  monitor: 'M3 4h18v13H3z M12 17v4 M8 21h8',
  book: 'M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15',
  volume: 'M3 9h4l5-4v14l-5-4H3z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12',
  mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l5 6 M21 9l-5 6',
  waveform: 'M3 10v4 M7.5 7v10 M12 4v16 M16.5 7v10 M21 10v4',
  stop: 'M6 6h12v12H6z',
  undo: 'M8 5l-5 5 5 5 M3 10h11a6 6 0 0 1 6 6v3',
  plus: 'M12 5v14 M5 12h14',
  trash: 'M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
  play: 'M7 4l13 8-13 8z',
  upload: 'M12 15V3 M7 8l5-5 5 5 M4 15v5h16v-5',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5',
  restart: 'M3 5v5h5 M3.5 9.5A8.5 8.5 0 1 1 4 16',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  eyeOff: 'M3 3l18 18 M7 7.3C4 9 2 12 2 12s3.5 6 10 6c1.7 0 3.2-.4 4.5-1 M10 6.2C17.5 4.8 22 12 22 12s-1 1.8-3.2 3.5',
  flag: 'M5 22V3 M5 4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  next: 'M4 12h15 M13 6l6 6-6 6',
  spin: 'M21 5v5h-5 M20.5 9.5A8.5 8.5 0 1 0 20 16',
  gift: 'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8H8a2.5 2.5 0 1 1 2.2-3.7z M12 8h4a2.5 2.5 0 1 0-2.2-3.7z',
  letter: 'M4 20l6-16h4l6 16 M7 14h10',
  snowflake: 'M12 2v20 M3.34 7l17.32 10 M3.34 17L20.66 7 M9 4l3 3 3-3 M9 20l3-3 3 3',
  pass: 'M3 12h12 M10 7l5 5-5 5 M20 6v12',
  check: 'M4 12l5 5L20 6',
  close: 'M6 6l12 12 M18 6L6 18',
  message: 'M3 4h18v13H9l-6 4z M8 9h8 M8 13h5',
  unlock: 'M5 10h14v10H5z M8 10V7a4 4 0 0 1 7.5-2 M12 14v2',
  trophy: 'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v2a4 4 0 0 0 4 4 M17 5h4v2a4 4 0 0 1-4 4 M12 15v5 M8 21h8',
};

withDefaults(
  defineProps<{
    icon?: keyof typeof ICON_PATHS;
    variant?: 'secondary' | 'primary' | 'action' | 'success' | 'danger' | 'danger-outline' | 'key';
    size?: 'sm' | 'md' | 'lg' | 'xl';
    block?: boolean;
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
  }>(),
  {
    icon: undefined,
    variant: 'secondary',
    size: 'md',
    block: false,
    type: 'button',
    disabled: false,
  },
);

const button = useTemplateRef<HTMLButtonElement>('button');
const focus = (): void => button.value?.focus();

defineExpose({ focus });
</script>

<style scoped>
.pult-button {
  --pult-button-content-size: 20px;
  --pult-button-padding-block: 12px;
  --pult-button-padding-inline: 20px;

  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  max-inline-size: 100%;
  padding: var(--pult-button-padding-block) var(--pult-button-padding-inline);
  color: var(--text);
  font: inherit;
  font-size: 16px;
  font-weight: 500;
  line-height: var(--pult-button-content-size);
  text-align: center;
  cursor: pointer;
  background: var(--night-400);
  border: 0;
  border-radius: 10px;
}

.pult-button--sm {
  --pult-button-content-size: 16px;
  --pult-button-padding-block: 10px;
  --pult-button-padding-inline: 16px;

  font-size: 14px;
}

.pult-button--lg {
  --pult-button-padding-block: 14px;
  --pult-button-padding-inline: 24px;

  gap: 8px;
  border-radius: 12px;
}

.pult-button--xl {
  --pult-button-content-size: 24px;
  --pult-button-padding-block: 18px;
  --pult-button-padding-inline: 24px;

  gap: 8px;
  font-size: 18px;
  border-radius: 12px;
}

.pult-button--block {
  inline-size: 100%;
}

.pult-button--primary {
  color: #1a1200;
  background: var(--gold);
}

.pult-button--primary:hover:not(:disabled) {
  background: var(--gold-light);
}

.pult-button--action {
  background: var(--green-dark);
}

.pult-button--success {
  background: var(--green);
}

.pult-button--danger {
  color: #fff;
  background: var(--red);
}

.pult-button--danger-outline {
  color: #ffb3b8;
  background: transparent;
  border: 1px solid #5a2a3a;
}

.pult-button--key {
  --pult-button-padding-block: 0px;
  --pult-button-padding-inline: 0px;

  color: #1b1b2e;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.25;
  background: #f1e4c6;
  border-radius: 10px;
}

.pult-button:disabled {
  cursor: default;
  opacity: 0.4;
}

.pult-button--key:hover:not(:disabled) {
  background: var(--gold);
}

.pult-button--key:disabled {
  color: #5a6a94;
  background: var(--night-600);
  opacity: 1;
}

.pult-button__icon {
  flex: none;
  width: var(--pult-button-content-size);
  height: var(--pult-button-content-size);
}

.pult-button__label {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
