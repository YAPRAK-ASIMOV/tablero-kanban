<script setup>
import { computed } from 'vue'
import { useKanbanStore } from '../stores/useKanbanStore'
import TaskCard from './TaskCard.vue'

const props = defineProps({
  column: {
    type: Object,
    required: true
  }
})

const store = useKanbanStore()

const cards = computed(() => {
  return store.cards
    .filter(card => card.columnId === props.column.id)
    .sort((a, b) => a.order - b.order)
})

const totalCards = computed(() => cards.value.length)

function onDrop(event, targetId = null) {
  const cardId = event.dataTransfer.getData('text/plain')

  if (!cardId || cardId === targetId) return

  if (!targetId) {
    store.moveCard(cardId, props.column.id)
    return
  }

  const remaining = cards.value.filter(
    card => card.id !== cardId
  )

  const index = remaining.findIndex(
    card => card.id === targetId
  )

  if (index !== -1) {
    store.reorderCards(cardId, index, props.column.id)
  }
}
</script>

<template>
  <section
    class="kanban-column"
    :class="column.id"
    @dragover.prevent
    @drop.prevent="onDrop($event)"
  >
    <div class="column-header">
      <h2>{{ column.title }}</h2>

      <span class="counter">
        {{ totalCards }}
      </span>
    </div>

    <div class="cards-container">
      <div
        v-for="card in cards"
        :key="card.id"
        @dragover.prevent
        @drop.stop.prevent="onDrop($event, card.id)"
      >
        <TaskCard :card="card" />
      </div>

      <p v-if="totalCards === 0" class="empty">
        No hay tareas
      </p>
    </div>
  </section>
</template>

<style scoped>
.kanban-column {
  background: #f1f5f9;
  border-radius: 12px;
  padding: 16px;
  min-height: 450px;
  border-top: 5px solid #64748b;
}

.por-hacer {
  border-top-color: #64748b;
}

.en-curso {
  border-top-color: #f59e0b;
}

.hecho {
  border-top-color: #22c55e;
}

.column-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.column-header h2 {
  font-size: 18px;
  color: #1e293b;
  margin: 0;
}

.counter {
  background: #e2e8f0;
  color: #334155;
  padding: 5px 12px;
  border-radius: 20px;
  font-weight: bold;
}

.cards-container {
  min-height: 350px;
}

.empty {
  color: #94a3b8;
  text-align: center;
  padding: 20px;
  font-size: 14px;
}
</style>