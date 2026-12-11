<script setup>
import { reactive, ref, watch } from 'vue'
import { useKanbanStore } from '../stores/useKanbanStore'

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  },
  task: {
    type: Object,
    default: null
  },
  defaultColumnId: {
    type: String,
    default: 'por-hacer'
  },
  isDark: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const store = useKanbanStore()

const PRESET_LABELS = [
  { name: 'Frontend', color: '#0284c7' },
  { name: 'Backend', color: '#7c3aed' },
  { name: 'Infraestructura', color: '#0d9488' },
  { name: 'Bug', color: '#dc2626' },
  { name: 'Documentación', color: '#d97706' }
]

const todayStr = () => new Date().toISOString().slice(0, 10)

const form = reactive({
  title: '',
  description: '',
  priority: 'Media',
  dueDate: '',
  columnId: 'por-hacer',
  subtitle: '',
  createdAt: todayStr(),
  assignee: '',
  labels: [],
  comments: [],
  attachments: []
})

const customLabelName = ref('')
const customLabelColor = ref('#ec4899')
const newCommentText = ref('')
const newCommentAuthor = ref('Jesús Cuevas')

function normalizeLabelKey(name = '') {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

function isLabelSelected(labelName) {
  const target = normalizeLabelKey(labelName)
  return form.labels.some((item) => normalizeLabelKey(item.name) === target)
}

function togglePresetLabel(preset) {
  const target = normalizeLabelKey(preset.name)
  const exists = form.labels.some((item) => normalizeLabelKey(item.name) === target)

  if (exists) {
    form.labels = form.labels.filter((item) => normalizeLabelKey(item.name) !== target)
  } else {
    form.labels.push({
      name: preset.name,
      color: preset.color
    })
  }
}

function addCustomLabel() {
  const cleanName = customLabelName.value.trim()
  if (!cleanName) return

  const target = normalizeLabelKey(cleanName)
  const existingIndex = form.labels.findIndex((item) => normalizeLabelKey(item.name) === target)

  if (existingIndex !== -1) {
    form.labels[existingIndex] = {
      name: cleanName,
      color: customLabelColor.value
    }
  } else {
    form.labels.push({
      name: cleanName,
      color: customLabelColor.value
    })
  }

  customLabelName.value = ''
}

function removeLabel(labelName) {
  const target = normalizeLabelKey(labelName)
  form.labels = form.labels.filter((item) => normalizeLabelKey(item.name) !== target)
}

watch(
  () => [props.open, props.task, props.defaultColumnId],
  ([isOpen]) => {
    if (!isOpen) return

    customLabelName.value = ''
    customLabelColor.value = '#ec4899'
    newCommentText.value = ''

    if (props.task) {
      form.title = props.task.title || ''
      form.description = props.task.description || ''
      form.priority = props.task.priority || 'Media'
      form.dueDate = props.task.dueDate || ''
      form.columnId = props.task.columnId || props.defaultColumnId || 'por-hacer'
      form.subtitle = props.task.subtitle || ''
      form.createdAt = props.task.createdAt || todayStr()
      form.assignee = props.task.assignee || ''
      form.labels = Array.isArray(props.task.labels)
        ? props.task.labels.map((l) => ({ ...l }))
        : []
      form.comments = Array.isArray(props.task.comments)
        ? props.task.comments.map((c) => ({ ...c }))
        : []
      form.attachments = Array.isArray(props.task.attachments)
        ? props.task.attachments.map((a) => ({ ...a }))
        : []
    } else {
      form.title = ''
      form.description = ''
      form.priority = 'Media'
      form.dueDate = ''
      form.columnId = props.defaultColumnId || 'por-hacer'
      form.subtitle = ''
      form.createdAt = todayStr()
      form.assignee = ''
      form.labels = []
      form.comments = []
      form.attachments = []
    }
  },
  { immediate: true }
)

function addComment() {
  const text = newCommentText.value.trim()
  if (!text) return

  form.comments.push({
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    author: newCommentAuthor.value.trim() || 'Integrante',
    text,
    date: new Date().toLocaleString('es-MX', {
      dateStyle: 'short',
      timeStyle: 'short'
    })
  })
  newCommentText.value = ''
}

function removeComment(id) {
  form.comments = form.comments.filter((c) => c.id !== id)
}

function handleFileAttach(event) {
  const files = Array.from(event.target.files || [])
  if (!files.length) return

  files.forEach((file) => {
    const reader = new FileReader()
    reader.onload = () => {
      form.attachments.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size: file.size,
        type: file.type || 'archivo',
        dataUrl: typeof reader.result === 'string' ? reader.result : ''
      })
    }
    reader.readAsDataURL(file)
  })

  event.target.value = ''
}

function removeAttachment(id) {
  form.attachments = form.attachments.filter((a) => a.id !== id)
}

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function saveTask() {
  if (!form.title.trim()) return

  const payload = {
    title: form.title,
    description: form.description,
    priority: form.priority,
    dueDate: form.dueDate,
    columnId: form.columnId,
    subtitle: form.subtitle,
    createdAt: form.createdAt,
    assignee: form.assignee,
    labels: form.labels,
    comments: form.comments,
    attachments: form.attachments
  }

  if (props.task?.id) {
    store.editCard(props.task.id, payload)
  } else {
    store.addCard(payload)
  }

  emit('close')
}

function handleDelete() {
  if (!props.task?.id) return
  store.deleteCard(props.task.id)
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal-panel" :class="{ 'is-dark': isDark }" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div>
            <span class="modal-tag">Gestión de tarjeta</span>
            <h2>{{ task ? 'Editar tarjeta' : 'Crear tarjeta' }}</h2>
          </div>

          <button
            type="button"
            class="close-btn"
            aria-label="Cerrar modal"
            @click="emit('close')"
          >
            ×
          </button>
        </div>

        <form class="modal-body" @submit.prevent="saveTask">
          <div class="field">
            <label for="task-title">Título *</label>
            <input
              id="task-title"
              v-model="form.title"
              type="text"
              required
              placeholder="Título de la tarjeta"
            />
          </div>

          <div class="field">
            <label for="task-desc">Descripción</label>
            <textarea
              id="task-desc"
              v-model="form.description"
              rows="3"
              placeholder="Describe los detalles de la tarjeta..."
            />
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="task-priority">Prioridad</label>
              <select id="task-priority" v-model="form.priority">
                <option value="Baja">Baja</option>
                <option value="Media">Media</option>
                <option value="Alta">Alta</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>

            <div class="field">
              <label for="task-due">Fecha límite</label>
              <input
                id="task-due"
                v-model="form.dueDate"
                type="date"
              />
            </div>
          </div>

          <!-- Etiquetas de color asignables -->
          <div class="section-box">
            <label>Etiquetas de color ({{ form.labels.length }})</label>

            <div class="preset-labels">
              <button
                v-for="preset in PRESET_LABELS"
                :key="preset.name"
                type="button"
                class="preset-chip"
                :class="{ 'is-selected': isLabelSelected(preset.name) }"
                :style="{
                  '--tag-color': preset.color
                }"
                @click="togglePresetLabel(preset)"
              >
                <span class="color-dot" :style="{ backgroundColor: preset.color }" />
                <span>{{ preset.name }}</span>
              </button>
            </div>

            <div class="custom-label-row">
              <input
                v-model="customLabelName"
                type="text"
                placeholder="Nueva etiqueta personalizada..."
                @keydown.enter.prevent="addCustomLabel"
              />
              <input
                v-model="customLabelColor"
                type="color"
                class="color-picker"
                title="Elegir color de etiqueta"
                aria-label="Elegir color de etiqueta"
              />
              <button
                type="button"
                class="mini-btn"
                @click="addCustomLabel"
              >
                Agregar
              </button>
            </div>

            <div v-if="form.labels.length" class="selected-labels-list">
              <span
                v-for="lbl in form.labels"
                :key="lbl.name"
                class="active-label-pill"
                :style="{
                  backgroundColor: `${lbl.color}22`,
                  borderColor: lbl.color,
                  color: isDark ? '#f8fafc' : '#0f172a'
                }"
              >
                <span class="color-dot" :style="{ backgroundColor: lbl.color }" />
                <span>{{ lbl.name }}</span>
                <button
                  type="button"
                  class="remove-label-btn"
                  aria-label="Quitar etiqueta"
                  @click="removeLabel(lbl.name)"
                >
                  ×
                </button>
              </span>
            </div>
            <p v-else class="hint">Sin etiquetas asignadas.</p>
          </div>

          <div class="grid-3">
            <div class="field">
              <label for="task-progress">Progreso / columna</label>
              <select id="task-progress" v-model="form.columnId">
                <option
                  v-for="col in store.columns"
                  :key="col.id"
                  :value="col.id"
                >
                  {{ col.title }}
                </option>
              </select>
            </div>

            <div class="field">
              <label for="task-assignee">Asignar a</label>
              <input
                id="task-assignee"
                v-model="form.assignee"
                type="text"
                list="team-members"
                placeholder="Integrante"
              />
              <datalist id="team-members">
                <option value="Jesús Cuevas" />
                <option value="Oscar Placencia" />
                <option value="Kenneth Navarro" />
              </datalist>
            </div>

            <div class="field">
              <label for="task-created">Fecha de creación</label>
              <input
                id="task-created"
                v-model="form.createdAt"
                type="date"
              />
            </div>
          </div>

          <div class="field">
            <label for="task-subtitle">Subtítulo (opcional)</label>
            <input
              id="task-subtitle"
              v-model="form.subtitle"
              type="text"
              placeholder="Subtítulo breve"
            />
          </div>

          <div class="section-box">
            <div class="section-top">
              <label for="task-files">Documentos adjuntos ({{ form.attachments.length }})</label>
              <label for="task-files" class="mini-btn">+ Adjuntar archivo</label>
              <input
                id="task-files"
                type="file"
                multiple
                class="sr-only-input"
                @change="handleFileAttach"
              />
            </div>

            <ul v-if="form.attachments.length" class="file-list">
              <li v-for="file in form.attachments" :key="file.id" class="file-item">
                <a
                  v-if="file.dataUrl"
                  :href="file.dataUrl"
                  :download="file.name"
                  class="file-link"
                >
                  {{ file.name }} <small>({{ formatSize(file.size) }})</small>
                </a>
                <span v-else class="file-link">
                  {{ file.name }} <small>({{ formatSize(file.size) }})</small>
                </span>
                <button
                  type="button"
                  class="tiny-del"
                  @click="removeAttachment(file.id)"
                >
                  Quitar
                </button>
              </li>
            </ul>
            <p v-else class="hint">Sin documentos adjuntos.</p>
          </div>

          <div class="section-box">
            <label>Comentarios ({{ form.comments.length }})</label>

            <div class="comment-composer">
              <input
                v-model="newCommentAuthor"
                type="text"
                class="author-input"
                placeholder="Autor"
              />
              <input
                v-model="newCommentText"
                type="text"
                placeholder="Escribe un comentario..."
                @keydown.enter.prevent="addComment"
              />
              <button
                type="button"
                class="mini-btn"
                @click="addComment"
              >
                Comentar
              </button>
            </div>

            <ul v-if="form.comments.length" class="comment-list">
              <li v-for="cmt in form.comments" :key="cmt.id" class="comment-item">
                <div class="comment-meta">
                  <strong>{{ cmt.author }}</strong>
                  <span>{{ cmt.date }}</span>
                </div>
                <p class="comment-text">{{ cmt.text }}</p>
                <button
                  type="button"
                  class="tiny-del"
                  @click="removeComment(cmt.id)"
                >
                  Eliminar
                </button>
              </li>
            </ul>
            <p v-else class="hint">Aún no hay comentarios en esta tarjeta.</p>
          </div>

          <div class="modal-footer">
            <button
              v-if="task"
              type="button"
              class="btn-danger"
              @click="handleDelete"
            >
              Eliminar tarjeta
            </button>

            <div class="footer-right">
              <button
                type="button"
                class="btn-secondary"
                @click="emit('close')"
              >
                Cancelar
              </button>
              <button type="submit" class="btn-primary">
                {{ task ? 'Guardar cambios' : 'Crear tarjeta' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.35);
  backdrop-filter: blur(6px);
}

.modal-panel {
  width: 100%;
  max-width: 640px;
  max-height: 90vh;
  overflow-y: auto;
  border-radius: 22px;
  padding: 22px;
  color: #0f172a;
  background: linear-gradient(
    160deg,
    rgba(255, 255, 255, 0.88),
    rgba(241, 245, 249, 0.8)
  );
  backdrop-filter: blur(22px) saturate(170%);
  -webkit-backdrop-filter: blur(22px) saturate(170%);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow:
    0 24px 50px -16px rgba(15, 23, 42, 0.35),
    inset 0 1.5px 0 0 rgba(255, 255, 255, 1);
}

.modal-panel.is-dark {
  color: #f8fafc;
  background: linear-gradient(
    160deg,
    rgba(15, 20, 32, 0.78),
    rgba(10, 14, 23, 0.68)
  );
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow:
    0 26px 54px -16px rgba(0, 0, 0, 0.85),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.14);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.1);
}

.is-dark .modal-header {
  border-bottom-color: rgba(255, 255, 255, 0.12);
}

.modal-tag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #0369a1;
}

.is-dark .modal-tag {
  color: #38bdf8;
}

.modal-header h2 {
  margin: 4px 0 0;
  font-size: 20px;
  color: #0f172a;
}

.is-dark .modal-header h2 {
  color: #f8fafc;
}

.close-btn {
  border: 1px solid rgba(15, 23, 42, 0.12);
  background: rgba(255, 255, 255, 0.7);
  color: #0f172a;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 700;
  font-size: 16px;
}

.is-dark .close-btn {
  background: rgba(30, 41, 59, 0.7);
  border-color: rgba(255, 255, 255, 0.14);
  color: #f8fafc;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field label,
.section-box > label {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

.is-dark .field label,
.is-dark .section-box > label {
  color: #e2e8f0;
}

.field input,
.field select,
.field textarea,
.comment-composer input,
.custom-label-row input[type='text'] {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 12px;
  border-radius: 12px;
  font-size: 14px;
  color: #0f172a;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(15, 23, 42, 0.14);
  outline: none;
}

.is-dark .field input,
.is-dark .field select,
.is-dark .field textarea,
.is-dark .comment-composer input,
.is-dark .custom-label-row input[type='text'] {
  color: #f8fafc;
  background: rgba(15, 23, 42, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.is-dark .field select option {
  background: #0f172a;
  color: #f8fafc;
}

.field input:focus,
.field select:focus,
.field textarea:focus,
.comment-composer input:focus,
.custom-label-row input[type='text']:focus {
  border-color: #0284c7;
  background: #ffffff;
}

.is-dark .field input:focus,
.is-dark .field select:focus,
.is-dark .field textarea:focus,
.is-dark .comment-composer input:focus,
.is-dark .custom-label-row input[type='text']:focus {
  border-color: #38bdf8;
  background: rgba(15, 23, 42, 0.85);
}

.preset-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.preset-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  color: #0f172a;
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(15, 23, 42, 0.14);
  transition: transform 0.12s ease, border-color 0.15s ease, background 0.15s ease;
}

.modal-panel.is-dark .preset-chip {
  color: #f1f5f9;
  background: rgba(15, 23, 42, 0.58);
  border-color: rgba(255, 255, 255, 0.14);
}

.preset-chip.is-selected {
  border-color: var(--tag-color);
  background: color-mix(in srgb, var(--tag-color) 20%, transparent);
}

.color-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  flex-shrink: 0;
}

.custom-label-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.custom-label-row input[type='text'] {
  flex: 1;
}

.color-picker {
  width: 40px;
  height: 36px;
  padding: 2px;
  border-radius: 10px;
  border: 1px solid rgba(15, 23, 42, 0.16);
  background: rgba(255, 255, 255, 0.8);
  cursor: pointer;
}

.modal-panel.is-dark .color-picker {
  border-color: rgba(255, 255, 255, 0.16);
  background: rgba(15, 23, 42, 0.7);
}

.selected-labels-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.active-label-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 10px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 12px;
  font-weight: 700;
}

.remove-label-btn {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  padding: 0 2px;
  cursor: pointer;
}

.grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.section-box {
  padding: 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.85);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.is-dark .section-box {
  background: rgba(15, 23, 42, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.section-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.mini-btn {
  padding: 6px 11px;
  border-radius: 10px;
  border: 1px solid rgba(2, 132, 199, 0.3);
  background: rgba(224, 242, 254, 0.85);
  color: #0369a1;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.is-dark .mini-btn {
  background: rgba(56, 189, 248, 0.16);
  border-color: rgba(56, 189, 248, 0.32);
  color: #7dd3fc;
}

.comment-composer {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.author-input {
  max-width: 140px;
}

.comment-composer input:nth-child(2) {
  flex: 1 1 180px;
}

.file-list,
.comment-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.file-item,
.comment-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(15, 23, 42, 0.08);
  font-size: 13px;
}

.is-dark .file-item,
.is-dark .comment-item {
  background: rgba(15, 23, 42, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.comment-item {
  flex-wrap: wrap;
}

.comment-meta {
  width: 100%;
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #475569;
}

.is-dark .comment-meta {
  color: #94a3b8;
}

.comment-text {
  margin: 0;
  flex: 1;
  color: #0f172a;
}

.is-dark .comment-text {
  color: #f1f5f9;
}

.file-link {
  color: #0369a1;
  text-decoration: none;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.is-dark .file-link {
  color: #7dd3fc;
}

.tiny-del {
  border: none;
  background: rgba(239, 68, 68, 0.14);
  color: #b91c1c;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.is-dark .tiny-del {
  background: rgba(239, 68, 68, 0.22);
  color: #fca5a5;
}

.hint {
  margin: 0;
  font-size: 12px;
  color: #64748b;
}

.is-dark .hint {
  color: #94a3b8;
}

.sr-only-input {
  position: fixed;
  opacity: 0;
  width: 1px;
  height: 1px;
  pointer-events: none;
}

.modal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 6px;
  padding-top: 12px;
  border-top: 1px solid rgba(15, 23, 42, 0.1);
}

.is-dark .modal-footer {
  border-top-color: rgba(255, 255, 255, 0.12);
}

.footer-right {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.btn-primary,
.btn-secondary,
.btn-danger {
  padding: 9px 15px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  border: none;
}

.btn-primary {
  background: #0284c7;
  color: #ffffff;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.78);
  color: #0f172a;
  border: 1px solid rgba(15, 23, 42, 0.14);
}

.is-dark .btn-secondary {
  background: rgba(30, 41, 59, 0.75);
  color: #f8fafc;
  border-color: rgba(255, 255, 255, 0.16);
}

.btn-danger {
  background: rgba(220, 38, 38, 0.14);
  color: #b91c1c;
  border: 1px solid rgba(220, 38, 38, 0.3);
}

.is-dark .btn-danger {
  background: rgba(239, 68, 68, 0.22);
  color: #fca5a5;
  border-color: rgba(248, 113, 113, 0.35);
}

@media (max-width: 640px) {
  .grid-3,
  .grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>