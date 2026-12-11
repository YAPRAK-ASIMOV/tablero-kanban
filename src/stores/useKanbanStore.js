import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'tablero_kanban_state_v1'

const DEFAULT_COLUMNS = [
  { id: 'por-hacer', title: 'Por hacer' },
  { id: 'en-curso', title: 'En curso' },
  { id: 'hecho', title: 'Hecho' }
]

const todayISO = () => new Date().toISOString().slice(0, 10)

const DEFAULT_CARDS = [
  {
    id: 'card-1',
    title: 'Configurar estructura del tablero',
    subtitle: 'Base de columnas y flujo visual',
    description: 'Revisar columnas por-hacer, en-curso y hecho',
    columnId: 'por-hacer',
    priority: 'Media',
    createdAt: todayISO(),
    dueDate: '',
    assignee: 'Oscar Placencia',
    comments: [],
    attachments: [],
    order: 0
  },
  {
    id: 'card-2',
    title: 'Conectar estado global con Pinia',
    subtitle: 'Persistencia local en navegador',
    description: 'Probar persistencia al recargar la página',
    columnId: 'en-curso',
    priority: 'Alta',
    createdAt: todayISO(),
    dueDate: '',
    assignee: 'Jesús Cuevas',
    comments: [],
    attachments: [],
    order: 0
  }
]

function normalizeCard(card, index = 0) {
  return {
    id: card.id || `card-${Date.now()}-${index}`,
    title: card.title || 'Sin título',
    subtitle: card.subtitle || '',
    description: card.description || '',
    columnId: card.columnId || 'por-hacer',
    priority: card.priority || 'Media',
    createdAt: card.createdAt || todayISO(),
    dueDate: card.dueDate || '',
    assignee: card.assignee || '',
    comments: Array.isArray(card.comments) ? card.comments : [],
    attachments: Array.isArray(card.attachments) ? card.attachments : [],
    order: typeof card.order === 'number' ? card.order : index
  }
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { columns: DEFAULT_COLUMNS, cards: DEFAULT_CARDS }
    }
    const parsed = JSON.parse(raw)
    return {
      columns:
        Array.isArray(parsed.columns) && parsed.columns.length
          ? parsed.columns
          : DEFAULT_COLUMNS,
      cards: Array.isArray(parsed.cards)
        ? parsed.cards.map((c, i) => normalizeCard(c, i))
        : DEFAULT_CARDS
    }
  } catch (err) {
    console.error('Error leyendo localStorage:', err)
    return { columns: DEFAULT_COLUMNS, cards: DEFAULT_CARDS }
  }
}

export const useKanbanStore = defineStore('kanban', () => {
  const initial = loadInitialState()
  const columns = ref(initial.columns)
  const cards = ref(initial.cards)

  watch(
    [columns, cards],
    () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            columns: columns.value,
            cards: cards.value
          })
        )
      } catch (err) {
        console.error('Error guardando en localStorage:', err)
      }
    },
    { deep: true }
  )

  function normalizeColumnOrder(columnId) {
    const inCol = cards.value
      .filter((c) => c.columnId === columnId)
      .sort((a, b) => a.order - b.order)

    inCol.forEach((card, idx) => {
      card.order = idx
    })
  }

  function addCard(payload = {}) {
    const cleanTitle = payload.title?.trim()
    if (!cleanTitle) return

    const validColumn = columns.value.some((col) => col.id === payload.columnId)
      ? payload.columnId
      : 'por-hacer'

    const colCards = cards.value.filter((c) => c.columnId === validColumn)
    const maxOrder = colCards.length ? Math.max(...colCards.map((c) => c.order)) : -1

    cards.value.push({
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      subtitle: (payload.subtitle || '').trim(),
      description: (payload.description || '').trim(),
      columnId: validColumn,
      priority: payload.priority || 'Media',
      createdAt: payload.createdAt || todayISO(),
      dueDate: payload.dueDate || '',
      assignee: (payload.assignee || '').trim(),
      comments: Array.isArray(payload.comments) ? payload.comments : [],
      attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
      order: maxOrder + 1
    })
  }

  function editCard(cardId, updates = {}) {
    const target = cards.value.find((c) => c.id === cardId)
    if (!target) return

    if (typeof updates.title === 'string' && updates.title.trim()) {
      target.title = updates.title.trim()
    }
    if (typeof updates.subtitle === 'string') {
      target.subtitle = updates.subtitle.trim()
    }
    if (typeof updates.description === 'string') {
      target.description = updates.description.trim()
    }
    if (typeof updates.priority === 'string') {
      target.priority = updates.priority
    }
    if (typeof updates.createdAt === 'string' && updates.createdAt) {
      target.createdAt = updates.createdAt
    }
    if (typeof updates.dueDate === 'string') {
      target.dueDate = updates.dueDate
    }
    if (typeof updates.assignee === 'string') {
      target.assignee = updates.assignee.trim()
    }
    if (Array.isArray(updates.comments)) {
      target.comments = updates.comments
    }
    if (Array.isArray(updates.attachments)) {
      target.attachments = updates.attachments
    }
    if (
      typeof updates.columnId === 'string' &&
      columns.value.some((col) => col.id === updates.columnId) &&
      updates.columnId !== target.columnId
    ) {
      moveCard(cardId, updates.columnId)
    }
  }

  function deleteCard(cardId) {
    const target = cards.value.find((c) => c.id === cardId)
    if (!target) return

    const colId = target.columnId
    cards.value = cards.value.filter((c) => c.id !== cardId)
    normalizeColumnOrder(colId)
  }

  function moveCard(cardId, targetColumnId, newIndex = null) {
    const card = cards.value.find((c) => c.id === cardId)
    const colExists = columns.value.some((col) => col.id === targetColumnId)
    if (!card || !colExists) return

    const oldColumnId = card.columnId
    card.columnId = targetColumnId

    const targetList = cards.value
      .filter((c) => c.columnId === targetColumnId && c.id !== cardId)
      .sort((a, b) => a.order - b.order)

    const insertAt =
      typeof newIndex === 'number' && newIndex >= 0 && newIndex <= targetList.length
        ? newIndex
        : targetList.length

    targetList.splice(insertAt, 0, card)
    targetList.forEach((c, idx) => {
      c.order = idx
    })

    if (oldColumnId !== targetColumnId) {
      normalizeColumnOrder(oldColumnId)
    }
  }

  function reorderCards(cardId, targetIndex, targetColumnId = null) {
    const card = cards.value.find((c) => c.id === cardId)
    if (!card) return

    const destinationCol = targetColumnId || card.columnId
    moveCard(cardId, destinationCol, targetIndex)
  }

  return {
    columns,
    cards,
    addCard,
    editCard,
    deleteCard,
    moveCard,
    reorderCards
  }
})