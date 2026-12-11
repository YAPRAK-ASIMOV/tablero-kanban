<script setup>
import { computed } from 'vue'

const props = defineProps({
  card: {
    type: Object,
    required: true
  }
})

const isOverdue = computed(() => {
  if (!props.card.dueDate) return false
  if (props.card.columnId === 'hecho') return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const due = new Date(
    props.card.dueDate.slice(0, 10) + 'T00:00:00'
  )

  return due < today
})

function onDragStart(event) {
  event.dataTransfer.setData('text/plain', props.card.id)
  event.dataTransfer.effectAllowed = 'move'
}
</script>

<template>
  <article
    class="task-card"
    :class="{ overdue: isOverdue }"
    draggable="true"
    @dragstart="onDragStart"
  >
    <h3>{{ card.title }}</h3>

    <p>{{ card.description }}</p>

    <small v-if="card.dueDate">
      Vencimiento: {{ card.dueDate }}
    </small>

    <span v-if="isOverdue" class="warning">
      ⚠️ Tarea vencida
    </span>
  </article>
</template>

<style scoped>
.task-card {
  background: white;
  color: #1e293b;
  padding: 16px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  margin-bottom: 12px;
  cursor: grab;
  box-shadow: 0 2px 5px #00000010;
}

.task-card:active {
  cursor: grabbing;
}

.task-card h3 {
  margin: 0 0 8px;
  font-size: 16px;
}

.task-card p {
  font-size: 14px;
  color: #64748b;
}

.overdue {
  border-left: 4px solid #ef4444;
  background: #fef2f2;
}

.warning {
  display: block;
  color: #dc2626;
  font-size: 12px;
  font-weight: bold;
  margin-top: 10px;
}
</style>