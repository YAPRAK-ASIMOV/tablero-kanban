#  Tablero Kanban — Vue 3 + Pinia + Vue Router

Aplicación web tipo Kanban con persistencia automática en `localStorage`, gestión de estado global con Pinia, navegación con Vue Router, Drag & Drop, indicadores de vencimiento, etiquetas de color y filtros combinables.

---

##  Reglas Generales del Equipo (Antes de Empezar)

* **Nadie trabaja directo en `main`:** `main` es la rama limpia y funcional del proyecto.
* **Repositorio:** `https://github.com/YAPRAK-ASIMOV/tablero-kanban.git`
* **Abrir terminal en VS Code:** Presiona `Ctrl + Shift + P`, escribe `Terminal: Create New Terminal` y da `Enter` (o presiona `Ctrl + ñ` / `Ctrl + ` ` según tu teclado).

---

##  Estructura del Proyecto

```text
tablero-kanban/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── KanbanColumn.vue     # Columna del tablero (Oscar Placencia)
│   │   ├── TaskCard.vue         # Tarjeta de tarea (Oscar Placencia)
│   │   ├── TaskModal.vue        # Modal CRUD de tarjetas y etiquetas (Kenneth Navarro)
│   │   └── FilterBar.vue        # Barra de filtros combinables (Kenneth Navarro)
│   ├── composables/             # Lógica reutilizable de filtros / utilidades
│   ├── router/
│   │   └── index.js             # ✅ Rutas de la aplicación (Jesús Cuevas)
│   ├── stores/
│   │   └── useKanbanStore.js    # ✅ Store de Pinia + localStorage (Jesús Cuevas)
│   ├── views/
│   │   └── KanbanView.vue       # Vista principal del tablero (Oscar Placencia)
│   ├── App.vue
│   └── main.js                  # ✅ Entrada principal con Pinia y Router (Jesús Cuevas)
└── package.json


Guías por Integrante
1.## Jesús Cuevas — Store de Pinia, localStorage y Router (✅ Completado) ##

Ya tienes el proyecto creado y subido en tu equipo (C:\Users\susej\tablero-kanban).

Abrir VS Code y carpeta: Abre tablero-kanban (File -> Open Folder...).

Crear y actualizar rama:

PowerShell
git checkout main
git pull origin main
git checkout -b feat/store-persistencia
Qué se programó:

Configurar Vue Router en src/router/index.js y conectarlo en src/main.js junto con Pinia.

Crear el Store de Pinia en src/stores/useKanbanStore.js con el estado compartido de las tarjetas y las 3 columnas (por-hacer, en-curso, hecho).

Agregar persistencia en localStorage para guardar automáticamente los cambios y recuperarlos al recargar.

Crear las acciones del Store para agregar, editar, eliminar, mover de columna y reordenar tarjetas.

Commit, Push y Pull Request:

PowerShell
git add .
git commit -m "feat: configurar pinia, router y persistencia en localStorage"
git push -u origin feat/store-persistencia
En GitHub: Pull requests -> New pull request, elegir base: main <- compare: feat/store-persistencia y crear el PR.

2. Oscar Placencia — Tablero con 3 Columnas, Drag & Drop y Contadores
Como el repositorio fue creado desde tu cuenta, Oscar primero debe aceptar la invitación de colaborador en GitHub y clonar el proyecto en su equipo.

Aceptar invitación y abrir VS Code: Aceptar la invitación al repo tablero-kanban en GitHub y abrir VS Code.

Clonar e instalar dependencias:

PowerShell
git clone [https://github.com/YAPRAK-ASIMOV/tablero-kanban.git](https://github.com/YAPRAK-ASIMOV/tablero-kanban.git)
cd tablero-kanban
npm install
(Luego abrir la carpeta tablero-kanban en VS Code con File -> Open Folder....)

Crear rama de trabajo:

PowerShell
git checkout main
git checkout -b feat/tablero-columnas
Qué debe programar:

Vista principal del tablero en src/views/KanbanView.vue con las 3 columnas fijas: Por hacer, En curso y Hecho.

Componentes reutilizables en src/components/: KanbanColumn.vue (cada columna) y TaskCard.vue (cada tarjeta).

Contador de tarjetas por columna usando computed para mostrar cuántas tareas hay en cada estado.

Drag & Drop: Permitir arrastrar tarjetas de una columna a otra y reordenarlas dentro de la misma columna conectándose a las acciones del store.

Indicador visual de tarjetas vencidas: Resaltar las tarjetas cuya fecha límite ya pasó.

Commit, Push y Pull Request:

PowerShell
git add .
git commit -m "feat: crear tablero kanban, contadores y drag and drop"
git push -u origin feat/tablero-columnas
En GitHub: Pull requests -> New pull request, elegir base: main <- compare: feat/tablero-columnas y crear el PR.

3. Kenneth Navarro — Modal CRUD, Etiquetas de Color, Filtros y Responsivo
Kenneth sigue el mismo arranque para descargar el proyecto y crear su propia rama.

Aceptar invitación y abrir VS Code: Aceptar la invitación al repo tablero-kanban en GitHub y abrir VS Code.

Clonar e instalar dependencias:

PowerShell
git clone [https://github.com/YAPRAK-ASIMOV/tablero-kanban.git](https://github.com/YAPRAK-ASIMOV/tablero-kanban.git)
cd tablero-kanban
npm install
(Luego abrir la carpeta tablero-kanban en VS Code con File -> Open Folder....)

Crear rama de trabajo:

PowerShell
git checkout main
git checkout -b feat/modal-crud-etiquetas
Qué debe programar:

Modal CRUD de tarjetas (src/components/TaskModal.vue): Formulario dentro de un modal para crear, editar y eliminar tarjetas con título, descripción, prioridad y fecha límite.

Etiquetas de color asignables: Selector dentro del modal para asignar colores/etiquetas a cada tarjeta y mostrarlas visualmente en la tarjeta.

Barra de filtros combinables (src/components/FilterBar.vue + lógica en composables/ o computed): Filtrar al mismo tiempo por texto (búsqueda), prioridad y etiqueta sin borrar las tarjetas originales del store.

Diseño responsivo: Ajustar los estilos CSS para que tanto las 3 columnas como el modal y los filtros se vean bien en pantalla de computadora y de celular.

Commit, Push y Pull Request:

PowerShell
git add .
git commit -m "feat: agregar modal CRUD, etiquetas de color y filtros combinables"
git push -u origin feat/modal-crud-etiquetas
En GitHub: Pull requests -> New pull request, elegir base: main <- compare: feat/modal-crud-etiquetas y crear el PR.