## ADDED Requirements

### Requirement: Panel de sidebar con changes y specs

El plugin SHALL contribuir un panel de sidebar (`ui: "components"`) que liste los changes de
`aspec/changes/` con su status y progreso derivados de `tasks.md`, y las capabilities de
`aspec/specs/`.

#### Scenario: Listado de changes con progreso

- **WHEN** el panel se abre en un workspace con `aspec/changes/<name>/tasks.md`
- **THEN** muestra una fila por change con su status (Planning / Not started / In progress / Ready to archive / Archived)
- **AND** muestra el progreso como `checked / total` de los checkboxes de `tasks.md`

#### Scenario: Tab de specs

- **WHEN** el usuario abre el tab Specs
- **THEN** el panel lista las capabilities de `aspec/specs/`
- **AND** permite filtrar por nombre

#### Scenario: Workspace sin Ancleto

- **WHEN** el workspace no tiene `aspec/`
- **THEN** el panel muestra una acción para inicializar Ancleto
- **AND** esa acción ejecuta `ancleto init` en el workspace

### Requirement: Acciones que lanzan el agente

El panel SHALL exponer acciones New, Apply, Verify y Archive que lancen el agente configurado en el
workspace y le envíen el comando de la skill correspondiente con el change seleccionado.

#### Scenario: Apply de un change

- **WHEN** el usuario pulsa Apply sobre un change seleccionado
- **THEN** el plugin lanza el agente configurado en el workspace
- **AND** envía `/cleto-apply <change>` al agente cuando está listo

#### Scenario: Archive con tasks incompletas

- **WHEN** el usuario pulsa Archive sobre un change con tareas sin completar
- **THEN** el panel advierte y pide confirmación
- **AND** sólo envía `/cleto-archive <change>` si el usuario confirma

#### Scenario: Agente sin skills de Ancleto

- **WHEN** el agente no tiene instaladas las skills `/cleto-*`
- **THEN** el plugin notifica el problema
- **AND** ofrece inicializar Ancleto en el workspace

### Requirement: Auto-refresh del panel

El panel SHALL refrescar su estado al cambiar de workspace, al editar archivos bajo `aspec/` y al
terminar un agente que el panel lanzó.

#### Scenario: Cambio de workspace

- **WHEN** el foco pasa a otro workspace
- **THEN** el panel vuelve a listar los changes y specs de ese workspace

#### Scenario: Edición de artifacts

- **WHEN** un archivo bajo `aspec/` cambia
- **THEN** el panel se refresca tras un debounce
- **AND** el progreso y los status reflejan el cambio

### Requirement: Capabilities mínimas del panel

El plugin SHALL declarar sólo las capabilities que el panel y sus acciones usan, y SHALL pedir
re-aprobación al agregarlas.

#### Scenario: Capabilities declaradas

- **WHEN** se valida el manifest con el panel
- **THEN** declara `agent:launch`, `agent:read`, `terminal:read` y `workspace:write` además de las existentes
- **AND** no declara capabilities sin uso
