import { createRouter, createWebHistory } from 'vue-router'
import KanbanView from '../views/KanbanView.vue'

const routes = [
  {
    path: '/',
    name: 'board',
    component: KanbanView
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

export default router