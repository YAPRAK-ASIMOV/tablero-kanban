<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  card: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['edit', 'delete'])

const isDraggable = ref(true)

const isOverdue = computed(() => {
  if (!props.card.dueDate) return false
  if (props.card.columnId === 'hecho') return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const due = new Date(`${props.card.dueDate.slice(0, 10)}T00:00:00`)
  return due < today
})

const priorityKey = computed(() => {
  const p = (props.card.priority || 'Media')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

  if (p === 'baja') return 'baja'
  if (p === 'alta') return 'alta'
  if (p === 'urgente') return 'urgente'
  return 'media'
})

function onDragStart(event) {
  if (!isDraggable.value) {
    event.preventDefault()
    return
  }
  event.dataTransfer.setData('text/plain', props.card.id)
  event.dataTransfer.effectAllowed = 'move'
}

function handleEdit(event) {
  event.preventDefault()
  event.stopPropagation()
  emit('edit', props.card)
}

function handleDelete(event) {
  event.preventDefault()
  event.stopPropagation()
  emit('delete', props.card.id)
}
</script>

<template>
  <article
    class="task-card"
    :class="{ overdue: isOverdue }"
    :draggable="isDraggable"
    @dragstart="onDragStart"
  >
    <div
      class="planner-ribbon"
      :class="`ribbon-${priorityKey}`"
      :title="`Prioridad: ${card.priority || 'Media'}`"
      aria-hidden="true"
    />

    <div class="card-top">
      <span class="badge priority" :class="`prio-${priorityKey}`">
        {{ card.priority || 'Media' }}
      </span>

      <div
        class="card-actions"
        @mousedown.stop="isDraggable = false"
        @mouseup.stop="isDraggable = true"
        @mouseleave="isDraggable = true"
      >
        <button
          type="button"
          class="action-btn"
          title="Editar tarjeta"
          aria-label="Editar tarjeta"
          @click="handleEdit"
        >
          ✏️
        </button>
        <button
          type="button"
          class="action-btn action-btn--del"
          title="Eliminar tarjeta"
          aria-label="Eliminar tarjeta"
          @click="handleDelete"
        >
          🗑️
        </button>
      </div>
    </div>

    <h3>{{ card.title }}</h3>
    <p v-if="card.subtitle" class="subtitle">{{ card.subtitle }}</p>
    <p v-if="card.description" class="desc">{{ card.description }}</p>

    <div class="meta-row">
      <span v-if="card.assignee" class="pill">👤 {{ card.assignee }}</span>
      <span v-if="card.comments?.length" class="pill">💬 {{ card.comments.length }}</span>
      <span v-if="card.attachments?.length" class="pill">📎 {{ card.attachments.length }}</span>
    </div>

    <div class="dates">
      <small v-if="card.createdAt">Creada: {{ card.createdAt }}</small>
      <small v-if="card.dueDate">Fecha límite: {{ card.dueDate }}</small>
    </div>

    <span v-if="isOverdue" class="warning">
      ⚠️ Tarea vencida
    </span>
  </article>
</template>

<style scoped>
.task-card {
  position: relative;
  overflow: visible;
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(12px) saturate(150%);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  color: #0f172a;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.9);
  cursor: grab;
  box-shadow:
    0 8px 20px -10px rgba(15, 23, 42, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 1);
  transition: transform 0.15s ease, box-shadow 0.2s ease;
}

.task-card:hover {
  transform: translateY(-2px);
}

.task-card:active {
  cursor: grabbing;
}

.planner-ribbon {
  position: absolute;
  top: -3px;
  right: 0px;
  width: 24px;
  height: 34px;
  border-radius: 3px 3px 0 0;
  clip-path: polygon(0 0, 100% 0, 100% 74%, 50% 100%, 0 74%);
  box-shadow: 0 6px 12px -4px rgba(15, 23, 42, 0.35);
  pointer-events: none;
  z-index: 2;
}

.ribbon-baja {
  background: linear-gradient(180deg, #22c55e, #15803d);
}

.ribbon-media {
  background: linear-gradient(180deg, #0ea5e9, #0369a1);
}

.ribbon-alta {
  background: linear-gradient(180deg, #facc15, #ca8a04);
}

.ribbon-urgente {
  background: linear-gradient(180deg, #ef4444, #b91c1c);
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.badge.priority {
  font-size: 11px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
}

.prio-baja {
  background: rgba(34, 197, 94, 0.18);
  color: #15803d;
}

.prio-media {
  background: rgba(2, 132, 199, 0.16);
  color: #0369a1;
}

.prio-alta {
  background: rgba(234, 179, 8, 0.22);
  color: #a16207;
}

.prio-urgente {
  background: rgba(220, 38, 38, 0.18);
  color: #b91c1c;
}

.card-actions {
  position: relative;
  z-index: 3;
  display: flex;
  gap: 5px;
}

.action-btn {
  border: 1px solid rgba(15, 23, 42, 0.12);
  background: rgba(255, 255, 255, 0.85);
  border-radius: 8px;
  padding: 4px 7px;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}

.action-btn:hover {
  background: #ffffff;
}

.action-btn--del:hover {
  background: rgba(239, 68, 68, 0.18);
}

.task-card h3 {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.subtitle {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 600;
  color: #0369a1;
}

.desc {
  margin: 0 0 8px;
  font-size: 13px;
  color: #475569;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(15, 23, 42, 0.08);
  color: #334155;
}

.dates {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  color: #64748b;
  font-size: 11px;
}

.overdue {
  border-left: 4px solid #ef4444;
  background: rgba(254, 242, 242, 0.85);
}

.warning {
  display: block;
  color: #dc2626;
  font-size: 12px;
  font-weight: 700;
  margin-top: 8px;
}
</style>