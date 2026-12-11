<script setup>
import { computed } from 'vue'
import { useKanbanStore } from '../stores/useKanbanStore'
import KanbanColumn from '../components/KanbanColumn.vue'

const store = useKanbanStore()

const totalTasks = computed(() => store.cards.length)
</script>

<template>
  <main class="kanban-view">
    <header class="board-header">
      <h1>Tablero Kanban</h1>
      <p>Organización y seguimiento de tareas</p>

      <div class="total">
        Total de tareas: {{ totalTasks }}
      </div>
    </header>

    <div class="board">
      <KanbanColumn
        v-for="column in store.columns"
        :key="column.id"
        :column="column"
      />
    </div>
  </main>
</template>

<style scoped>
.kanban-view {
  min-height: 100vh;
  background: #f8fafc;
  padding: 30px;
  box-sizing: border-box;
  text-align: left;
  font-family: Arial, sans-serif;
}

.board-header {
  margin-bottom: 30px;
}

.board-header h1 {
  color: #0f172a;
  font-size: 32px;
  margin: 0;
}

.board-header p {
  color: #64748b;
  margin-top: 10px;
}

.total {
  display: inline-block;
  background: #dbeafe;
  color: #1d4ed8;
  padding: 10px 16px;
  border-radius: 8px;
  font-weight: bold;
  margin-top: 10px;
}

.board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

@media (max-width: 768px) {
  .board {
    grid-template-columns: 1fr;
  }

  .kanban-view {
    padding: 15px;
  }
}
</style>