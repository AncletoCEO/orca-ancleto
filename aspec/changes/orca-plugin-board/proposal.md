# Proposal: Board Kanban de changes para Ancleto en Orca

## Problem

El panel `Ancleto` del sidebar lista los changes, pero es una columna angosta: no permite ver el
**ciclo de vida** completo (creados → en progreso → listos → archivados) de un vistazo, ni comparar
changes entre sí. Falta una vista amplia y visual, equivalente al board de OpenSpec, para entender
qué se creó, qué está en curso y qué se archivó.

## Proposed change

Agregar al plugin existente un **board Kanban** como **custom editor** de Orca:

- Archivo `aspec/board.ancleto` (se crea desde el comando o desde el menú de archivos nuevos).
- Columnas por status derivado de `tasks.md` + `aspec/changes/archive/`:
  **Planning · Not started · In progress · Ready to archive · Archived** (Archived empieza colapsada).
- Cards con nombre del change, barra de progreso (`checked/total`), próxima tarea y fecha.
- Click en una card abre el detalle (proposal / design / tasks / delta specs) dentro del board.
- Acciones **Apply / Verify / Archive** por card, reutilizando el request `changes.action` del worker
  (que lanza el agente con `/cleto-*`); Archive advierte si quedan tasks.
- Comando `Ancleto: abrir board` que garantiza `aspec/board.ancleto` y lo abre en un tab.
- Auto-refresh: el board escucha `state.changed` del worker (mismo watcher/eventos del panel).

## Scope

**In scope**

- Custom editor `.ancleto` (`board/main.ts`) con las 5 columnas y cards.
- `contributes.newFiles` para crear `aspec/board.ancleto` y comando para abrirlo.
- Detalle de un change dentro del board (lectura de sus archivos vía worker).
- Acciones Apply/Verify/Archive reutilizando `changes.action`.
- Reuso del modelo de status existente (`src/aspec.ts`); sin reimplementar.
- `workspace:write` + `editor.open` para abrir el board y archivos.

**Out of scope**

- Editar artifacts desde el board (solo lectura + acciones).
- Drag & drop entre columnas (el status lo define el filesystem, no el board).
- Stores compartidos / multi-repo.
- Copiar el board de OpenSpec (Apache-2.0): sólo patrón.

## Risks

- **Estado derivado del filesystem**: el board no debe permitir mover cards manualmente; el status
  se recalcula. Mitigación: sin drag & drop; refresco por eventos.
- **Custom editor sin Node**: corre en frame aislado; sólo habla con Orca (`plugin.request`). Toda la
  lectura/escritura vive en el worker.
- **Sincronización**: el board abierto debe reflejar cambios de archivos/agentes. Mitigación:
  `state.changed` + `plugin.request('changes.list')` al abrir y en cada evento.
- **Tamaño**: boards con muchos changes archivados. Mitigación: Archived colapsada y límite de
  cards renderizadas con "load more".

## Decisiones

- **memory_key:** ancleto-board-custom-editor
  **Elección:** board como custom editor `.ancleto` a pantalla completa.
  **Descartado:** ampliar el panel del sidebar; una segunda panel.
  **Justificación:** un Kanban necesita ancho; el custom editor da un tab completo y es el patrón de
  OpenSpec. El sidebar queda para el listado compacto.
  **Refs:** Orca plugin-authoring (Custom editors); `jameslatajan/orca-openspec` (board)
  **Estado:** propuesto

- **memory_key:** ancleto-board-status-source
  **Elección:** status 100% derivado de `tasks.md` + `archive/` (sin estado propio ni drag & drop).
  **Descartado:** persistir el status en el board y permitir mover cards.
  **Justificación:** el filesystem es la fuente de verdad; evita divergencia con los artifacts.
  **Refs:** `src/aspec.ts` (`deriveStatus`); `aspec/changes/**/tasks.md`
  **Estado:** propuesto

- **memory_key:** ancleto-board-actions-reuse
  **Elección:** las acciones del board reutilizan el request `changes.action` del worker.
  **Descartado:** lógica de acciones duplicada en el editor.
  **Justificación:** una sola implementación (agent.launch + terminal.sendText) usada por panel y
  board; el editor sigue sin acceso directo a procesos.
  **Refs:** `orca-plugin-panel` (`changes.action`); Orca host API (`plugin.request`)
  **Estado:** propuesto

## Success criteria

- Existe `aspec/board.ancleto` y el comando lo abre en un tab.
- El board muestra columnas por status con cards, progreso y próxima tarea.
- Archivados aparecen en su columna (colapsada) y se distinguen de los activos.
- Apply/Verify/Archive desde una card lanzan el agente igual que el panel.
- El board se refresca al cambiar archivos o al terminar un agente.
- `orca plugin validate .` y `orca plugin check .` pasan; tests del modelo/board en verde.
