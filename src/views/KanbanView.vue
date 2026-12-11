<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useKanbanStore } from '../stores/useKanbanStore'
import KanbanColumn from '../components/KanbanColumn.vue'
import FilterBar from '../components/FilterBar.vue'

const STORAGE_BG_KEY = 'kanban_custom_background_v1'

const store = useKanbanStore()

const searchQuery = ref('')
const selectedPriority = ref('todas')
const selectedAssignee = ref('todos')
const selectedDueFilter = ref('todas')

function normalizeText(value = '') {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

const assigneesList = computed(() => {
  const base = ['Jesús Cuevas', 'Oscar Placencia', 'Kenneth Navarro']
  const extra = store.cards
    .map((c) => (c.assignee || '').trim())
    .filter(Boolean)

  const map = new Map()
  ;[...base, ...extra].forEach((name) => {
    const key = normalizeText(name)
    if (!map.has(key)) {
      map.set(key, name)
    }
  })
  return Array.from(map.values())
})

function getDueStatus(card) {
  if (!card.dueDate || card.columnId === 'hecho') return 'none'
  const due = new Date(`${card.dueDate.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(due.getTime())) return 'none'

  const start = new Date()
  start.setHours(0, 0, 0, 0)

  if (due < start) return 'overdue'

  const end = new Date(start)
  end.setDate(end.getDate() + 7)
  end.setHours(23, 59, 59, 999)

  if (due >= start && due <= end) return 'week'
  return 'later'
}

const filteredCards = computed(() => {
  const q = normalizeText(searchQuery.value)

  return store.cards.filter((card) => {
    if (q) {
      const haystack = normalizeText(
        `${card.title || ''} ${card.subtitle || ''} ${card.description || ''} ${card.assignee || ''}`
      )
      if (!haystack.includes(q)) return false
    }

    if (selectedPriority.value !== 'todas') {
      if ((card.priority || 'Media') !== selectedPriority.value) return false
    }

    if (selectedAssignee.value !== 'todos') {
      if (normalizeText(card.assignee || '') !== normalizeText(selectedAssignee.value)) {
        return false
      }
    }

    if (selectedDueFilter.value !== 'todas') {
      const status = getDueStatus(card)
      if (selectedDueFilter.value === 'semana' && status !== 'week') return false
      if (selectedDueFilter.value === 'vencidas' && status !== 'overdue') return false
    }

    return true
  })
})

function resetFilters() {
  searchQuery.value = ''
  selectedPriority.value = 'todas'
  selectedAssignee.value = 'todos'
  selectedDueFilter.value = 'todas'
}

const totalTasks = computed(() => filteredCards.value.length)

const todoCount = computed(
  () => filteredCards.value.filter((c) => c.columnId === 'por-hacer').length
)

const inProgressCount = computed(
  () => filteredCards.value.filter((c) => c.columnId === 'en-curso').length
)

const doneCount = computed(
  () => filteredCards.value.filter((c) => c.columnId === 'hecho').length
)

function countByMember(keywords) {
  return filteredCards.value.filter((c) => {
    const assignee = normalizeText(c.assignee || '')
    return keywords.some((kw) => assignee.includes(kw))
  }).length
}

const memberStats = computed(() => [
  {
    name: 'Jesús Cuevas',
    count: countByMember(['jesus', 'cuevas'])
  },
  {
    name: 'Oscar Placencia',
    count: countByMember(['oscar', 'placencia'])
  },
  {
    name: 'Kenneth Navarro',
    count: countByMember(['kenneth', 'navarro'])
  }
])

const dueThisWeekCount = computed(
  () => filteredCards.value.filter((card) => getDueStatus(card) === 'week').length
)

const menuOpen = ref(false)
const fileInputRef = ref(null)
const customBackground = ref('')

const boardStyle = computed(() => {
  if (!customBackground.value) return {}

  return {
    backgroundImage: `linear-gradient(rgba(238, 244, 251, 0.35), rgba(226, 238, 252, 0.45)), url("${customBackground.value}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundAttachment: 'fixed'
  }
})

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function handleBackgroundChange(event) {
  menuOpen.value = false
  const file = event.target.files?.[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    event.target.value = ''
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result !== 'string') return
    customBackground.value = reader.result
    try {
      localStorage.setItem(STORAGE_BG_KEY, reader.result)
    } catch {
      // Si la imagen es muy pesada para localStorage, sigue aplicándose en la sesión actual
    }
  }
  reader.readAsDataURL(file)

  event.target.value = ''
}

function resetBackground() {
  customBackground.value = ''
  menuOpen.value = false
  localStorage.removeItem(STORAGE_BG_KEY)
}

function handleOutsideClick(event) {
  if (!event.target.closest('.bg-menu-wrapper')) {
    menuOpen.value = false
  }
}

onMounted(() => {
  const savedBg = localStorage.getItem(STORAGE_BG_KEY)
  if (savedBg) {
    customBackground.value = savedBg
  }
  document.addEventListener('click', handleOutsideClick)
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})
</script>

<template>
  <main class="kanban-view" :style="boardStyle">
    <header class="board-header glass-header">
      <div class="header-text">
        <h1>Tablero Kanban</h1>
        <p>Organización y seguimiento de tareas</p>
      </div>

      <div class="header-actions">
        <div class="total">
          Total de tareas: {{ totalTasks }}
        </div>

        <div class="bg-menu-wrapper">
          <button
            type="button"
            class="icon-btn"
            title="Opciones de fondo"
            aria-label="Opciones de fondo"
            @click.stop="toggleMenu"
          >
            <svg
              class="icon-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </button>

          <div v-if="menuOpen" class="dropdown-menu">
            <label
              for="bg-file-input"
              class="dropdown-item"
            >
              Cambiar fondo / background
            </label>

            <button
              v-if="customBackground"
              type="button"
              class="dropdown-item dropdown-item--muted"
              @click="resetBackground"
            >
              Restablecer fondo
            </button>
          </div>

          <input
            id="bg-file-input"
            ref="fileInputRef"
            type="file"
            accept="image/*"
            class="sr-only-input"
            @change="handleBackgroundChange"
          />
        </div>
      </div>
    </header>

    <FilterBar
      v-model:search="searchQuery"
      v-model:priority="selectedPriority"
      v-model:assignee="selectedAssignee"
      v-model:due-filter="selectedDueFilter"
      :assignees-list="assigneesList"
      @reset="resetFilters"
    />

    <div class="board">
      <KanbanColumn
        v-for="column in store.columns"
        :key="column.id"
        :column="column"
        :cards-list="filteredCards"
      />
    </div>

    <section class="kpi-section" aria-label="Indicadores clave del tablero">
      <article class="kpi-card">
        <span class="kpi-label">Estado de actividades</span>
        <div class="kpi-status-grid">
          <div class="status-pill status-todo">
            <span>Por hacer</span>
            <strong>{{ todoCount }}</strong>
          </div>
          <div class="status-pill status-progress">
            <span>En curso</span>
            <strong>{{ inProgressCount }}</strong>
          </div>
          <div class="status-pill status-done">
            <span>Hechas</span>
            <strong>{{ doneCount }}</strong>
          </div>
        </div>
      </article>

      <article class="kpi-card">
        <span class="kpi-label">Asignadas por integrante</span>
        <ul class="kpi-members">
          <li v-for="member in memberStats" :key="member.name" class="member-row">
            <span>{{ member.name }}</span>
            <strong class="member-count">{{ member.count }}</strong>
          </li>
        </ul>
      </article>

      <article class="kpi-card kpi-card--highlight">
        <span class="kpi-label">Por vencer en la semana</span>
        <div class="kpi-week-value">
          <strong>{{ dueThisWeekCount }}</strong>
          <span>{{ dueThisWeekCount === 1 ? 'actividad próxima' : 'actividades próximas' }}</span>
        </div>
        <small class="kpi-sub">Próximos 7 días (sin incluir Hechas)</small>
      </article>
    </section>
  </main>
</template>

<style scoped>
.kanban-view {
  min-height: 100vh;
  padding: 30px;
  box-sizing: border-box;
  text-align: left;
  font-family: inherit;
  background-color: #eef4fb;
  background-image:
    radial-gradient(circle at 12% 14%, rgba(56, 189, 248, 0.34), transparent 42%),
    radial-gradient(circle at 86% 18%, rgba(167, 139, 250, 0.28), transparent 45%),
    radial-gradient(circle at 52% 88%, rgba(52, 211, 153, 0.22), transparent 48%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.65), rgba(226, 238, 252, 0.85));
}

.board-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 20px;
  padding: 20px 24px;
  border-radius: 20px;
  background: linear-gradient(
    145deg,
    rgba(255, 255, 255, 0.76),
    rgba(255, 255, 255, 0.48)
  );
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.82);
  box-shadow:
    0 16px 34px -18px rgba(15, 23, 42, 0.22),
    inset 0 1.5px 0 0 rgba(255, 255, 255, 0.95);
}

.board-header h1 {
  color: #0f172a;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 0;
}

.board-header p {
  color: #475569;
  margin: 6px 0 0;
  font-size: 15px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.total {
  display: inline-flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.75);
  color: #0369a1;
  border: 1px solid rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  padding: 10px 16px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 14px;
  box-shadow:
    0 6px 16px -8px rgba(3, 105, 161, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 1);
}

.bg-menu-wrapper {
  position: relative;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  cursor: pointer;
  color: #0f172a;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow:
    0 6px 16px -8px rgba(15, 23, 42, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 1);
  transition: transform 0.15s ease, background 0.2s ease;
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.92);
  transform: translateY(-1px);
}

.icon-svg {
  width: 20px;
  height: 20px;
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 225px;
  padding: 6px;
  border-radius: 14px;
  z-index: 999;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(18px) saturate(165%);
  -webkit-backdrop-filter: blur(18px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow:
    0 16px 32px -12px rgba(15, 23, 42, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 1);
}

.dropdown-item {
  display: block;
  box-sizing: border-box;
  width: 100%;
  text-align: left;
  background: transparent;
  border: none;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  cursor: pointer;
  transition: background 0.15s ease;
}

.dropdown-item:hover {
  background: rgba(14, 165, 233, 0.14);
  color: #0369a1;
}

.dropdown-item--muted {
  color: #475569;
  font-weight: 500;
}

.sr-only-input {
  position: fixed;
  opacity: 0;
  width: 1px;
  height: 1px;
  pointer-events: none;
}

.board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  align-items: start;
}

.kpi-section {
  margin-top: 24px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.kpi-card {
  border-radius: 20px;
  padding: 18px 20px;
  background: linear-gradient(
    155deg,
    rgba(255, 255, 255, 0.78),
    rgba(241, 245, 249, 0.56)
  );
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.86);
  box-shadow:
    0 16px 32px -18px rgba(15, 23, 42, 0.24),
    inset 0 1.5px 0 0 rgba(255, 255, 255, 0.95);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.kpi-card--highlight {
  border-top: 4px solid #0284c7;
}

.kpi-label {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #475569;
}

.kpi-status-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.status-pill {
  padding: 10px 8px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.status-pill span {
  font-size: 11px;
  font-weight: 600;
  color: #475569;
}

.status-pill strong {
  font-size: 20px;
  color: #0f172a;
}

.status-todo {
  border-bottom: 3px solid #0284c7;
}

.status-progress {
  border-bottom: 3px solid #d97706;
}

.status-done {
  border-bottom: 3px solid #059669;
}

.kpi-members {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.member-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 11px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.68);
  border: 1px solid rgba(15, 23, 42, 0.07);
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}

.member-count {
  background: rgba(2, 132, 199, 0.14);
  color: #0369a1;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 13px;
}

.kpi-week-value {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.kpi-week-value strong {
  font-size: 34px;
  line-height: 1;
  color: #0369a1;
}

.kpi-week-value span {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}

.kpi-sub {
  font-size: 12px;
  color: #64748b;
}

@media (max-width: 900px) {
  .board,
  .kpi-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .kanban-view {
    padding: 15px;
  }

  .board-header {
    padding: 16px;
  }

  .board-header h1 {
    font-size: 24px;
  }
}
</style>