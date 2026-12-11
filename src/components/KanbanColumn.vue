<script setup>
import { computed, ref } from 'vue'
import { useKanbanStore } from '../stores/useKanbanStore'
import TaskCard from './TaskCard.vue'
import TaskModal from './TaskModal.vue'

const props = defineProps({
  column: {
    type: Object,
    required: true
  },
  cardsList: {
    type: Array,
    default: null
  },
  isDark: {
    type: Boolean,
    default: false
  }
})

const store = useKanbanStore()

const modalOpen = ref(false)
const selectedTask = ref(null)

const sourceCards = computed(() => {
  return Array.isArray(props.cardsList) ? props.cardsList : store.cards
})

const cards = computed(() => {
  return sourceCards.value
    .filter((card) => card.columnId === props.column.id)
    .sort((a, b) => a.order - b.order)
})

const totalCards = computed(() => cards.value.length)

function openCreateModal() {
  selectedTask.value = null
  modalOpen.value = true
}

function openEditModal(card) {
  selectedTask.value = { ...card }
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
  selectedTask.value = null
}

function deleteTaskDirect(cardId) {
  store.deleteCard(cardId)
}

function onDrop(event, targetId = null) {
  const cardId = event.dataTransfer.getData('text/plain')

  if (!cardId || cardId === targetId) return

  if (!targetId) {
    store.moveCard(cardId, props.column.id)
    return
  }

  const remaining = cards.value.filter((card) => card.id !== cardId)
  const index = remaining.findIndex((card) => card.id === targetId)

  if (index !== -1) {
    store.reorderCards(cardId, index, props.column.id)
  }
}
</script>

<template>
  <section
    class="kanban-column glass-column-light"
    :class="[column.id, { 'is-dark': isDark }]"
    @dragover.prevent
    @drop.prevent="onDrop($event)"
  >
    <div class="column-header">
      <div class="header-left">
        <h2>{{ column.title }}</h2>
        <span class="counter">{{ totalCards }}</span>
      </div>

      <button
        type="button"
        class="add-icon-btn"
        :title="`Agregar actividad en ${column.title}`"
        :aria-label="`Agregar actividad en ${column.title}`"
        @click.stop="openCreateModal"
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
    </div>

    <div class="cards-container">
      <div
        v-for="card in cards"
        :key="card.id"
        @dragover.prevent
        @drop.stop.prevent="onDrop($event, card.id)"
      >
        <TaskCard
          :card="card"
          :is-dark="isDark"
          @edit="openEditModal"
          @delete="deleteTaskDirect"
        />
      </div>

      <p v-if="totalCards === 0" class="empty">
        No hay tareas
      </p>
    </div>

    <TaskModal
      :open="modalOpen"
      :task="selectedTask"
      :default-column-id="column.id"
      :is-dark="isDark"
      @close="closeModal"
    />
  </section>
</template>

<style scoped>
.kanban-column {
  position: relative;
  overflow: hidden;
  background: linear-gradient(
    160deg,
    rgba(255, 255, 255, 0.72) 0%,
    rgba(241, 245, 249, 0.56) 55%,
    rgba(226, 232, 240, 0.48) 100%
  );
  backdrop-filter: blur(20px) saturate(165%);
  -webkit-backdrop-filter: blur(20px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-top: 4px solid #64748b;
  border-radius: 20px;
  padding: 18px;
  min-height: 450px;
  box-shadow:
    0 18px 36px -18px rgba(15, 23, 42, 0.24),
    inset 0 1.5px 0 0 rgba(255, 255, 255, 0.9);
  transition: transform 0.2s ease, border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
}

.kanban-column.is-dark {
  background: linear-gradient(
    160deg,
    rgba(15, 20, 32, 0.62) 0%,
    rgba(10, 14, 23, 0.46) 55%,
    rgba(8, 11, 19, 0.42) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.13);
  border-top-width: 4px;
  box-shadow:
    0 20px 40px -18px rgba(0, 0, 0, 0.7),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.14);
}

.kanban-column::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 85px;
  background: linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0.55),
    rgba(255, 255, 255, 0)
  );
  pointer-events: none;
}

.kanban-column.is-dark::before {
  background: linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0.08),
    rgba(255, 255, 255, 0)
  );
}

.por-hacer {
  border-top-color: #0284c7;
}

.en-curso {
  border-top-color: #d97706;
}

.hecho {
  border-top-color: #059669;
}

.column-header {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.08);
}

.is-dark .column-header {
  border-bottom-color: rgba(255, 255, 255, 0.1);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.column-header h2 {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.1px;
  color: #0f172a;
  margin: 0;
}

.is-dark .column-header h2 {
  color: #f8fafc;
}

.counter {
  background: rgba(255, 255, 255, 0.78);
  color: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
}

.is-dark .counter {
  background: rgba(15, 23, 42, 0.62);
  color: #f1f5f9;
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.add-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  background: rgba(255, 255, 255, 0.85);
  color: #0369a1;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 10px;
  cursor: pointer;
  box-shadow:
    0 4px 12px -6px rgba(3, 105, 161, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 1);
  transition: transform 0.15s ease, background 0.2s ease, color 0.2s ease;
}

.add-icon-btn:hover {
  background: #0284c7;
  color: #ffffff;
  transform: translateY(-1px);
}

.is-dark .add-icon-btn {
  background: rgba(15, 23, 42, 0.62);
  color: #38bdf8;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow:
    0 4px 12px -6px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.is-dark .add-icon-btn:hover {
  background: #0284c7;
  color: #ffffff;
}

.cards-container {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 350px;
}

.empty {
  color: #475569;
  background: rgba(255, 255, 255, 0.38);
  border: 1px dashed rgba(15, 23, 42, 0.16);
  border-radius: 14px;
  text-align: center;
  padding: 24px 16px;
  margin: 8px 0 0;
  font-size: 14px;
}

.is-dark .empty {
  color: #94a3b8;
  background: rgba(15, 23, 42, 0.34);
  border: 1px dashed rgba(255, 255, 255, 0.16);
}
</style>