<script setup>
import { computed } from 'vue'

const props = defineProps({
  search: {
    type: String,
    default: ''
  },
  priority: {
    type: String,
    default: 'todas'
  },
  assignee: {
    type: String,
    default: 'todos'
  },
  dueFilter: {
    type: String,
    default: 'todas'
  },
  assigneesList: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'update:search',
  'update:priority',
  'update:assignee',
  'update:dueFilter',
  'reset'
])

const hasActiveFilters = computed(() => {
  return (
    props.search.trim() !== '' ||
    props.priority !== 'todas' ||
    props.assignee !== 'todos' ||
    props.dueFilter !== 'todas'
  )
})
</script>

<template>
  <section class="filter-bar" aria-label="Filtros del tablero">
    <div class="filter-item filter-search">
      <label for="filter-text">Buscar</label>
      <input
        id="filter-text"
        :value="search"
        type="text"
        placeholder="Título, descripción o persona..."
        @input="emit('update:search', $event.target.value)"
      />
    </div>

    <div class="filter-item">
      <label for="filter-priority">Prioridad</label>
      <select
        id="filter-priority"
        :value="priority"
        @change="emit('update:priority', $event.target.value)"
      >
        <option value="todas">Todas</option>
        <option value="Baja">Baja</option>
        <option value="Media">Media</option>
        <option value="Alta">Alta</option>
        <option value="Urgente">Urgente</option>
      </select>
    </div>

    <div class="filter-item">
      <label for="filter-assignee">Asignado</label>
      <select
        id="filter-assignee"
        :value="assignee"
        @change="emit('update:assignee', $event.target.value)"
      >
        <option value="todos">Todos</option>
        <option
          v-for="person in assigneesList"
          :key="person"
          :value="person"
        >
          {{ person }}
        </option>
      </select>
    </div>

    <div class="filter-item">
      <label for="filter-due">Vencimiento</label>
      <select
        id="filter-due"
        :value="dueFilter"
        @change="emit('update:dueFilter', $event.target.value)"
      >
        <option value="todas">Todas</option>
        <option value="semana">Por vencer (7 días)</option>
        <option value="vencidas">Vencidas</option>
      </select>
    </div>

    <div v-if="hasActiveFilters" class="filter-actions">
      <button
        type="button"
        class="clear-btn"
        @click="emit('reset')"
      >
        Limpiar filtros
      </button>
    </div>
  </section>
</template>

<style scoped>
.filter-bar {
  display: grid;
  grid-template-columns: minmax(210px, 1.6fr) repeat(3, minmax(140px, 1fr)) auto;
  gap: 12px;
  align-items: end;
  margin-bottom: 22px;
  padding: 16px 20px;
  border-radius: 18px;
  background: linear-gradient(
    145deg,
    rgba(255, 255, 255, 0.76),
    rgba(241, 245, 249, 0.54)
  );
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 14px 28px -16px rgba(15, 23, 42, 0.2),
    inset 0 1.5px 0 0 rgba(255, 255, 255, 0.95);
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.filter-item label {
  font-size: 12px;
  font-weight: 700;
  color: #334155;
  letter-spacing: 0.02em;
}

.filter-item input,
.filter-item select {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 13px;
  color: #0f172a;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(15, 23, 42, 0.14);
  outline: none;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.filter-item input:focus,
.filter-item select:focus {
  border-color: #0284c7;
  background: #ffffff;
}

.filter-actions {
  display: flex;
  align-items: center;
}

.clear-btn {
  padding: 9px 14px;
  border-radius: 12px;
  border: 1px solid rgba(2, 132, 199, 0.3);
  background: rgba(255, 255, 255, 0.88);
  color: #0369a1;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, transform 0.15s ease;
}

.clear-btn:hover {
  background: #0284c7;
  color: #ffffff;
  transform: translateY(-1px);
}

@media (max-width: 1024px) {
  .filter-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-search {
    grid-column: 1 / -1;
  }

  .filter-actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
}

@media (max-width: 600px) {
  .filter-bar {
    grid-template-columns: 1fr;
    padding: 14px;
  }
}
</style>