import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'tablero_kanban_state_v1'

const DEFAULT_COLUMNS = [
  { id: 'por-hacer', title: 'Por hacer' },
  { id: 'en-curso', title: 'En curso' },
  { id: 'hecho', title: 'Hecho' }
]

const DEFAULT_CARDS = [
  {
    id: 'card-1',
    title: 'Configurar estructura del tablero',
    description: 'Revisar columnas por-hacer, en-curso y hecho',
    columnId: 'por-hacer',
    order: 0
  },
  {
    id: 'card-2',
    title: 'Conectar estado global con Pinia',
    description: 'Probar persistencia al recargar la página',
    columnId: 'en-curso',
    order: 0
  }
]

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { columns: DEFAULT_COLUMNS, cards: DEFAULT_CARDS }
    }
    const parsed = JSON.parse(raw)
    return {
      columns: Array.isArray(parsed.columns) && parsed.columns.length ? parsed.columns : DEFAULT_COLUMNS,
      cards: Array.isArray(parsed.cards) ? parsed.cards : DEFAULT_CARDS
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

  // 1. Agregar tarjeta
  function addCard({ title, description = '', columnId = 'por-hacer' }) {
    const cleanTitle = title?.trim()
    if (!cleanTitle) return

    const validColumn = columns.value.some((col) => col.id === columnId) ? columnId : 'por-hacer'
    const colCards = cards.value.filter((c) => c.columnId === validColumn)
    const maxOrder = colCards.length ? Math.max(...colCards.map((c) => c.order)) : -1

    cards.value.push({
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      description: description.trim(),
      columnId: validColumn,
      order: maxOrder + 1
    })
  }

  // 2. Editar tarjeta
  function editCard(cardId, updates) {
    const target = cards.value.find((c) => c.id === cardId)
    if (!target) return

    if (typeof updates.title === 'string' && updates.title.trim()) {
      target.title = updates.title.trim()
    }
    if (typeof updates.description === 'string') {
      target.description = updates.description.trim()
    }
    if (typeof updates.columnId === 'string' && columns.value.some((col) => col.id === updates.columnId)) {
      moveCard(cardId, updates.columnId)
    }
  }

  // 3. Eliminar tarjeta
  function deleteCard(cardId) {
    const target = cards.value.find((c) => c.id === cardId)
    if (!target) return

    const colId = target.columnId
    cards.value = cards.value.filter((c) => c.id !== cardId)
    normalizeColumnOrder(colId)
  }

  // 4. Mover tarjeta de columna (opcionalmente a un índice específico)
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

  // 5. Reordenar tarjetas dentro de una columna (o entre columnas)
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