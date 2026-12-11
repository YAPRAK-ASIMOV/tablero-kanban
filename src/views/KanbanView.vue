<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useKanbanStore } from '../stores/useKanbanStore'
import KanbanColumn from '../components/KanbanColumn.vue'
import FilterBar from '../components/FilterBar.vue'

const STORAGE_BG_KEY = 'kanban_custom_background_v1'
const STORAGE_THEME_KEY = 'kanban_theme_v1'
const STORAGE_SOUND_KEY = 'kanban_done_sound_v1'
const STORAGE_SOUND_NAME_KEY = 'kanban_done_sound_name_v1'

const store = useKanbanStore()

const theme = ref('light')
const isDark = computed(() => theme.value === 'dark')

watch(theme, (val) => {
  try {
    localStorage.setItem(STORAGE_THEME_KEY, val)
  } catch {
    // Ignorar si localStorage no está disponible
  }
})

function toggleTheme() {
  theme.value = isDark.value ? 'light' : 'dark'
  menuOpen.value = false
}

// --- Sonido de notificación MP3 al pasar a "Hecho" ---
const customSound = ref('')
const customSoundName = ref('')
const soundFileInputRef = ref(null)
const prevColumnByCardId = new Map()
let isInitialCardSnapshot = true

function triggerSoundPicker() {
  soundFileInputRef.value?.click()
}

function playDoneSound() {
  if (!customSound.value) return
  try {
    const audio = new Audio(customSound.value)
    audio.volume = 0.85
    audio.currentTime = 0
    audio.play().catch(() => {
      // Si el navegador bloquea autoplay sin interacción previa, se ignora sin romper nada
    })
  } catch {
    // Ignorar errores de reproducción
  }
}

function handleSoundChange(event) {
  const file = event.target.files?.[0]
  if (!file) return

  const isMp3 =
    file.type === 'audio/mpeg' ||
    file.type === 'audio/mp3' ||
    file.name.toLowerCase().endsWith('.mp3')

  if (!isMp3) {
    event.target.value = ''
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result !== 'string') return
    customSound.value = reader.result
    customSoundName.value = file.name
    try {
      localStorage.setItem(STORAGE_SOUND_KEY, reader.result)
      localStorage.setItem(STORAGE_SOUND_NAME_KEY, file.name)
    } catch {
      // Si el MP3 excede la cuota de localStorage, sigue funcionando en esta sesión
    }
    playDoneSound()
  }
  reader.readAsDataURL(file)

  event.target.value = ''
}

function resetSound() {
  customSound.value = ''
  customSoundName.value = ''
  localStorage.removeItem(STORAGE_SOUND_KEY)
  localStorage.removeItem(STORAGE_SOUND_NAME_KEY)
}

watch(
  () =>
    store.cards.map((c) => ({
      id: c.id,
      columnId: c.columnId
    })),
  (currentList) => {
    if (isInitialCardSnapshot) {
      prevColumnByCardId.clear()
      currentList.forEach((item) => prevColumnByCardId.set(item.id, item.columnId))
      isInitialCardSnapshot = false
      return
    }

    const activeIds = new Set()
    for (const item of currentList) {
      activeIds.add(item.id)
      const previousCol = prevColumnByCardId.get(item.id)
      if (previousCol && previousCol !== 'hecho' && item.columnId === 'hecho') {
        playDoneSound()
      }
      prevColumnByCardId.set(item.id, item.columnId)
    }

    for (const key of Array.from(prevColumnByCardId.keys())) {
      if (!activeIds.has(key)) {
        prevColumnByCardId.delete(key)
      }
    }
  },
  { deep: true }
)

// --- Filtros ---
const searchQuery = ref('')
const selectedPriority = ref('todas')
const selectedLabelFilter = ref('todas')
const selectedAssignee = ref('todos')
const selectedDueFilter = ref('todas')

function normalizeText(value = '') {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

const labelsList = computed(() => {
  const base = ['Frontend', 'Backend', 'Infraestructura', 'Bug', 'Documentación']
  const extra = store.cards.flatMap((c) =>
    Array.isArray(c.labels) ? c.labels.map((l) => (l.name || '').trim()).filter(Boolean) : []
  )

  const map = new Map()
  ;[...base, ...extra].forEach((name) => {
    const key = normalizeText(name)
    if (!map.has(key)) {
      map.set(key, name)
    }
  })
  return Array.from(map.values())
})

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
    const cardLabels = Array.isArray(card.labels) ? card.labels : []
    const labelNamesText = cardLabels.map((l) => l.name || '').join(' ')

    if (q) {
      const haystack = normalizeText(
        `${card.title || ''} ${card.subtitle || ''} ${card.description || ''} ${card.assignee || ''} ${labelNamesText}`
      )
      if (!haystack.includes(q)) return false
    }

    if (selectedPriority.value !== 'todas') {
      if ((card.priority || 'Media') !== selectedPriority.value) return false
    }

    if (selectedLabelFilter.value !== 'todas') {
      const targetLabel = normalizeText(selectedLabelFilter.value)
      const hasMatch = cardLabels.some((l) => normalizeText(l.name || '') === targetLabel)
      if (!hasMatch) return false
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
  selectedLabelFilter.value = 'todas'
  selectedAssignee.value = 'todos'
  selectedDueFilter.value = 'todas'
}

// --- KPIs ---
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

// --- Menú de Opciones y Fondo ---
const menuOpen = ref(false)
const fileInputRef = ref(null)
const customBackground = ref('')

const boardStyle = computed(() => {
  if (!customBackground.value) return {}

  const overlay = isDark.value
    ? 'linear-gradient(rgba(9, 13, 22, 0.42), rgba(15, 23, 42, 0.52))'
    : 'linear-gradient(rgba(238, 244, 251, 0.35), rgba(226, 238, 252, 0.45))'

  return {
    backgroundImage: `${overlay}, url("${customBackground.value}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundAttachment: 'fixed'
  }
})

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function triggerBackgroundPicker() {
  fileInputRef.value?.click()
  menuOpen.value = false
}

function handleBackgroundChange(event) {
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
  if (!event.target.closest('.options-menu-wrapper')) {
    menuOpen.value = false
  }
}

onMounted(() => {
  const savedBg = localStorage.getItem(STORAGE_BG_KEY)
  if (savedBg) {
    customBackground.value = savedBg
  }
  const savedTheme = localStorage.getItem(STORAGE_THEME_KEY)
  if (savedTheme === 'dark' || savedTheme === 'light') {
    theme.value = savedTheme
  }
  const savedSound = localStorage.getItem(STORAGE_SOUND_KEY)
  const savedSoundName = localStorage.getItem(STORAGE_SOUND_NAME_KEY)
  if (savedSound) {
    customSound.value = savedSound
    customSoundName.value = savedSoundName || 'Sonido MP3 guardado'
  }
  document.addEventListener('click', handleOutsideClick)
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})
</script>

<template>
  <main
    class="kanban-view"
    :class="{ 'is-dark': isDark }"
    :data-theme="theme"
    :style="boardStyle"
  >
    <header class="board-header glass-header">
      <div class="header-text">
        <h1>Tablero Kanban</h1>
        <p>Organización y seguimiento de tareas</p>
      </div>

      <div class="header-actions">
        <div class="total">
          Total de tareas: {{ totalTasks }}
        </div>

        <div class="options-menu-wrapper">
          <button
            type="button"
            class="options-btn"
            title="Opciones del tablero"
            aria-label="Opciones del tablero"
            :aria-expanded="menuOpen"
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
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Opciones</span>
          </button>

          <div v-if="menuOpen" class="dropdown-menu" @click.stop>
            <div class="menu-section-title">Apariencia</div>

            <button
              type="button"
              class="dropdown-item"
              @click="toggleTheme"
            >
              <span>{{ isDark ? 'Cambiar a modo claro' : 'Cambiar a modo noche' }}</span>
            </button>

            <button
              type="button"
              class="dropdown-item"
              @click="triggerBackgroundPicker"
            >
              <span>Cambiar fondo / background</span>
            </button>

            <button
              v-if="customBackground"
              type="button"
              class="dropdown-item dropdown-item--muted"
              @click="resetBackground"
            >
              <span>Restablecer fondo</span>
            </button>

            <div class="menu-divider" />

            <div class="menu-section-title">Notificación al pasar a Hecho</div>

            <button
              type="button"
              class="dropdown-item"
              @click="triggerSoundPicker"
            >
              <span>Elegir archivo MP3</span>
            </button>

            <div v-if="customSound" class="sound-status-box">
              <span class="sound-file-name" :title="customSoundName">
                Audio: {{ customSoundName }}
              </span>
              <div class="sound-actions">
                <button
                  type="button"
                  class="sound-mini-btn"
                  @click="playDoneSound"
                >
                  Probar
                </button>
                <button
                  type="button"
                  class="sound-mini-btn sound-mini-btn--danger"
                  @click="resetSound"
                >
                  Quitar
                </button>
              </div>
            </div>
            <p v-else class="sound-empty-hint">
              Sin MP3 seleccionado
            </p>
          </div>

          <input
            id="bg-file-input"
            ref="fileInputRef"
            type="file"
            accept="image/*"
            class="sr-only-input"
            @change="handleBackgroundChange"
          />

          <input
            id="done-sound-input"
            ref="soundFileInputRef"
            type="file"
            accept=".mp3,audio/mpeg,audio/mp3"
            class="sr-only-input"
            @change="handleSoundChange"
          />
        </div>
      </div>
    </header>

    <FilterBar
      v-model:search="searchQuery"
      v-model:priority="selectedPriority"
      v-model:label-filter="selectedLabelFilter"
      v-model:assignee="selectedAssignee"
      v-model:due-filter="selectedDueFilter"
      :labels-list="labelsList"
      :assignees-list="assigneesList"
      :is-dark="isDark"
      @reset="resetFilters"
    />

    <div class="board">
      <KanbanColumn
        v-for="column in store.columns"
        :key="column.id"
        :column="column"
        :cards-list="filteredCards"
        :is-dark="isDark"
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
  transition: background-color 0.25s ease, color 0.25s ease;
}

.kanban-view.is-dark {
  background-color: #090d16;
  background-image:
    radial-gradient(circle at 14% 16%, rgba(14, 165, 233, 0.2), transparent 45%),
    radial-gradient(circle at 85% 20%, rgba(139, 92, 246, 0.18), transparent 46%),
    radial-gradient(circle at 50% 88%, rgba(16, 185, 129, 0.14), transparent 48%),
    linear-gradient(180deg, rgba(9, 13, 22, 0.72), rgba(15, 23, 42, 0.82));
}

.board-header {
  position: relative;
  z-index: 30;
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

.is-dark .board-header {
  background: linear-gradient(
    145deg,
    rgba(15, 20, 32, 0.62),
    rgba(10, 14, 23, 0.44)
  );
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    0 18px 36px -18px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.16);
}

.board-header h1 {
  color: #0f172a;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 0;
}

.is-dark .board-header h1 {
  color: #f8fafc;
}

.board-header p {
  color: #475569;
  margin: 6px 0 0;
  font-size: 15px;
}

.is-dark .board-header p {
  color: #94a3b8;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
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

.is-dark .total {
  background: rgba(15, 23, 42, 0.58);
  color: #38bdf8;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    0 6px 16px -8px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.options-menu-wrapper {
  position: relative;
  z-index: 40;
}

.options-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding: 0 15px;
  border-radius: 14px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow:
    0 6px 16px -8px rgba(15, 23, 42, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 1);
  transition: transform 0.15s ease, background 0.2s ease, border-color 0.2s ease;
}

.options-btn:hover {
  background: rgba(255, 255, 255, 0.92);
  transform: translateY(-1px);
}

.is-dark .options-btn {
  color: #f8fafc;
  background: rgba(15, 20, 32, 0.58);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow:
    0 6px 16px -8px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.is-dark .options-btn:hover {
  background: rgba(24, 32, 50, 0.74);
}

.icon-svg {
  width: 18px;
  height: 18px;
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 265px;
  padding: 8px;
  border-radius: 16px;
  z-index: 1200;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(18px) saturate(165%);
  -webkit-backdrop-filter: blur(18px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow:
    0 18px 36px -12px rgba(15, 23, 42, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 1);
}

.is-dark .dropdown-menu {
  background: rgba(12, 16, 26, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow:
    0 20px 40px -12px rgba(0, 0, 0, 0.8),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.menu-section-title {
  padding: 4px 10px 6px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
}

.is-dark .menu-section-title {
  color: #94a3b8;
}

.menu-divider {
  height: 1px;
  margin: 6px 4px;
  background: rgba(15, 23, 42, 0.1);
}

.is-dark .menu-divider {
  background: rgba(255, 255, 255, 0.12);
}

.dropdown-item {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  text-align: left;
  white-space: nowrap;
  background: transparent;
  border: none;
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.is-dark .dropdown-item {
  color: #f1f5f9;
}

.dropdown-item:hover {
  background: rgba(14, 165, 233, 0.14);
  color: #0369a1;
}

.is-dark .dropdown-item:hover {
  background: rgba(56, 189, 248, 0.16);
  color: #7dd3fc;
}

.dropdown-item--muted {
  color: #475569;
  font-weight: 500;
}

.is-dark .dropdown-item--muted {
  color: #94a3b8;
}

.sound-status-box {
  margin-top: 4px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(2, 132, 199, 0.08);
  border: 1px solid rgba(2, 132, 199, 0.18);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.is-dark .sound-status-box {
  background: rgba(56, 189, 248, 0.1);
  border-color: rgba(56, 189, 248, 0.22);
}

.sound-file-name {
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.is-dark .sound-file-name {
  color: #e2e8f0;
}

.sound-actions {
  display: flex;
  gap: 6px;
}

.sound-mini-btn {
  padding: 4px 9px;
  border-radius: 8px;
  border: 1px solid rgba(2, 132, 199, 0.3);
  background: rgba(255, 255, 255, 0.85);
  color: #0369a1;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.is-dark .sound-mini-btn {
  background: rgba(15, 23, 42, 0.72);
  color: #7dd3fc;
  border-color: rgba(56, 189, 248, 0.3);
}

.sound-mini-btn--danger {
  color: #b91c1c;
  border-color: rgba(220, 38, 38, 0.3);
}

.is-dark .sound-mini-btn--danger {
  color: #fca5a5;
  border-color: rgba(248, 113, 113, 0.35);
}

.sound-empty-hint {
  margin: 2px 0 2px;
  padding: 0 12px;
  font-size: 12px;
  color: #64748b;
}

.is-dark .sound-empty-hint {
  color: #94a3b8;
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

.is-dark .kpi-card {
  background: linear-gradient(
    155deg,
    rgba(15, 20, 32, 0.62),
    rgba(10, 14, 23, 0.44)
  );
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    0 18px 36px -18px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.14);
}

.kpi-card--highlight {
  border-top: 4px solid #0284c7;
}

.is-dark .kpi-card--highlight {
  border-top-color: #38bdf8;
}

.kpi-label {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #475569;
}

.is-dark .kpi-label {
  color: #94a3b8;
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

.is-dark .status-pill {
  background: rgba(15, 23, 42, 0.48);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.status-pill span {
  font-size: 11px;
  font-weight: 600;
  color: #475569;
}

.is-dark .status-pill span {
  color: #cbd5e1;
}

.status-pill strong {
  font-size: 20px;
  color: #0f172a;
}

.is-dark .status-pill strong {
  color: #f8fafc;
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

.is-dark .member-row {
  background: rgba(15, 23, 42, 0.48);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f1f5f9;
}

.member-count {
  background: rgba(2, 132, 199, 0.14);
  color: #0369a1;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 13px;
}

.is-dark .member-count {
  background: rgba(56, 189, 248, 0.18);
  color: #7dd3fc;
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

.is-dark .kpi-week-value strong {
  color: #38bdf8;
}

.kpi-week-value span {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}

.is-dark .kpi-week-value span {
  color: #e2e8f0;
}

.kpi-sub {
  font-size: 12px;
  color: #64748b;
}

.is-dark .kpi-sub {
  color: #94a3b8;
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