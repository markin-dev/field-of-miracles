<template>
  <div class="confirm-dialog" @click.self="emit('cancel')">
    <div class="confirm-dialog__window" role="dialog" aria-modal="true">
      <p class="confirm-dialog__message">{{ request.message }}</p>

      <div class="confirm-dialog__actions">
        <PultButton ref="cancelButton" icon="close" @click="emit('cancel')">Отмена</PultButton>

        <PultButton icon="check" variant="danger" @click="emit('confirm')">{{ request.confirmLabel }}</PultButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import type { ConfirmRequest } from '@/ui/composables/useConfirm';
import PultButton from './PultButton.vue';

defineProps<{
  request: ConfirmRequest;
}>();

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

const cancelButton = useTemplateRef<InstanceType<typeof PultButton>>('cancelButton');

const handleKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') {
    emit('cancel');
  }
};

onMounted(() => {
  // Фокус на «Отмене»: случайный Enter не должен ничего удалять
  cancelButton.value?.focus();
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown));
</script>

<style scoped>
.confirm-dialog {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(3, 8, 20, 0.7);
}

.confirm-dialog__window {
  width: 100%;
  max-width: 520px;
  padding: 28px;
  background: #16244a;
  border: 1px solid var(--night-400);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.confirm-dialog__message {
  margin: 0;
  font-size: 20px;
  line-height: 1.4;
  white-space: pre-line;
}

.confirm-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}
</style>
