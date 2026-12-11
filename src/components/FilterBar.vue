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
  labelFilter: {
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
  labelsList: {
    type: Array,
    default: () => []
  },
  assigneesList: {
    type: Array,
    default: () => []
  },
  isDark: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:search',
  'update:priority',
  'update:labelFilter',
  'update:assignee',
  'update:dueFilter',
  'reset'
])

const hasActiveFilters = computed(() => {
  return (
    props.search.trim() !== '' ||
    props.priority !== 'todas' ||
    props.labelFilter !== 'todas' ||
    props.assignee !== 'todos' ||
    props.dueFilter !== 'todas'
  )
})
</script>

<template>
  <section
    class="filter-bar"
    :class="{ 'is-dark': isDark }"
    aria-label="Filtros del tablero"
  >
    <div class="filter-item filter-search">
      <label for="filter-text">Buscar</label>
      <input
        id="filter-text"
        :value="search"
        type="text"
        placeholder="Título, descripción, etiqueta o persona..."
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
      <label for="filter-label">Etiqueta</label>
      <select
        id="filter-label"
        :value="labelFilter"
        @change="emit('update:labelFilter', $event.target.value)"
      >
        <option value="todas">Todas</option>
        <option
          v-for="lbl in labelsList"
          :key="lbl"
          :value="lbl"
        >
          {{ lbl }}
        </option>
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
  grid-template-columns: minmax(200px, 1.5fr) repeat(4, minmax(125px, 1fr)) auto;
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

.filter-bar.is-dark {
  background: linear-gradient(
    145deg,
    rgba(15, 20, 32, 0.62),
    rgba(10, 14, 23, 0.44)
  );
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    0 16px 32px -16px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.14);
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

.filter-bar.is-dark .filter-item label {
  color: #cbd5e1;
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

.filter-bar.is-dark .filter-item input,
.filter-bar.is-dark .filter-item select {
  color: #f8fafc;
  background: rgba(15, 23, 42, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.filter-bar.is-dark .filter-item select option {
  background: #0f172a;
  color: #f8fafc;
}

.filter-item input:focus,
.filter-item select:focus {
  border-color: #0284c7;
  background: #ffffff;
}

.filter-bar.is-dark .filter-item input:focus,
.filter-bar.is-dark .filter-item select:focus {
  border-color: #38bdf8;
  background: rgba(15, 23, 42, 0.82);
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

.filter-bar.is-dark .clear-btn {
  background: rgba(56, 189, 248, 0.14);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.32);
}

.filter-bar.is-dark .clear-btn:hover {
  background: #0284c7;
  color: #ffffff;
}

@media (max-width: 1120px) {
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