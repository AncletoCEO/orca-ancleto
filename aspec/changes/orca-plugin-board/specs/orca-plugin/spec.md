## ADDED Requirements

### Requirement: Board Kanban de changes

El plugin SHALL ofrecer un board Kanban como custom editor de archivos `.ancleto` que muestre los
changes agrupados por su status derivado de `tasks.md` y `aspec/changes/archive/`.

#### Scenario: Columnas por status

- **WHEN** el usuario abre `aspec/board.ancleto`
- **THEN** el board muestra las columnas Planning, Not started, In progress, Ready to archive y Archived
- **AND** cada card muestra el progreso `checked/total` y la próxima tarea del change

#### Scenario: Archivados

- **WHEN** existen changes bajo `aspec/changes/archive/`
- **THEN** aparecen en la columna Archived
- **AND** la columna Archived empieza colapsada y se puede expandir

#### Scenario: Sin drag & drop

- **WHEN** el usuario interactúa con una card
- **THEN** el board no cambia el status del change
- **AND** el status sólo cambia cuando cambian los artifacts en el filesystem

### Requirement: Detalle de un change en el board

El board SHALL mostrar el detalle de un change (proposal, design, tasks y specs) al seleccionar su
card, leyendo los archivos a través del worker.

#### Scenario: Abrir detalle

- **WHEN** el usuario hace click en una card
- **THEN** el board muestra tabs con `proposal.md`, `design.md`, `tasks.md` y los deltas de `specs/`
- **AND** el contenido lo entrega el worker vía `changes.detail`

### Requirement: Apertura del board

El plugin SHALL permitir crear y abrir `aspec/board.ancleto` desde Orca.

#### Scenario: Abrir board

- **WHEN** el usuario ejecuta `Ancleto: abrir board`
- **THEN** el worker asegura `aspec/board.ancleto` y lo abre en un tab de editor
- **AND** el board carga los changes del workspace

#### Scenario: Crear board nuevo

- **WHEN** el usuario crea un archivo nuevo de tipo Ancleto board
- **THEN** se crea un `.ancleto` con el template mínimo
- **AND** se abre en el custom editor del board

### Requirement: Acciones del board

El board SHALL ofrecer Apply, Verify y Archive por card, reutilizando la acción `changes.action` del
worker.

#### Scenario: Apply desde el board

- **WHEN** el usuario pulsa Apply en una card
- **THEN** el board envía `changes.action` con `{ action: "apply", change }`
- **AND** el worker lanza el agente con `/cleto-apply <change>`

#### Scenario: Archive con tasks incompletas

- **WHEN** el usuario pulsa Archive en una card con tareas sin completar
- **THEN** el board advierte y pide confirmación
- **AND** sólo envía la acción si el usuario confirma
