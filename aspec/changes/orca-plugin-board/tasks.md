# Tasks: Board Kanban de changes para Ancleto en Orca

> Extiende el plugin: agrega `customEditors`, `newFiles`, un comando y `workspace:write`. Reusa el
> modelo de status (`src/aspec.ts`) y la acción `changes.action` del worker.

## Fase 1 — Datos para el board

- [ ] 1.1 Extender `src/aspec.ts` con fecha (mtime de la carpeta) y `archived` ya presente en `ChangeSummary`.
- [ ] 1.2 Request `changes.detail` en el worker: devuelve `proposal.md`, `design.md`, `tasks.md` y deltas de `specs/` de un change (texto).
- [ ] 1.3 Agrupar por columna en el board (Planning / Not started / In progress / Ready to archive / Archived).

## Fase 2 — Board como custom editor

- [ ] 2.1 `board/main.ts`: página del board en frame aislado; pide `changes.list` con `orca.plugin.request`.
- [ ] 2.2 Render de columnas con cards (nombre, progreso, próxima tarea, fecha); Archivados colapsada.
- [ ] 2.3 Click en card → panel de detalle con tabs proposal/design/tasks/specs (vía `changes.detail`).
- [ ] 2.4 "Load more" para columnas grandes (p.ej. Archived).

## Fase 3 — Apertura

- [ ] 3.1 `contributes.newFiles`: crear `aspec/board.ancleto` (template mínimo).
- [ ] 3.2 Comando `ancleto.openBoard`: asegura `aspec/board.ancleto` y lo abre con `editor.open`.
- [ ] 3.3 Guardar `aspec/board.ancleto` en `.gitignore` del proyecto o versionarlo (decidir; default: versionar).

## Fase 4 — Acciones

- [ ] 4.1 Botones Apply/Verify/Archive en cada card → `plugins.request('changes.action', { action, change })`.
- [ ] 4.2 Archive advierte si quedan tasks; confirmación antes de enviar.
- [ ] 4.3 Refresco tras acción/evento (`state.changed`).

## Fase 5 — Manifest y verificación

- [ ] 5.1 `orca-plugin.json`: `customEditors` (`.ancleto`, entry `board/main.ts`), `newFiles`, comando `ancleto.openBoard`, capability `workspace:write`.
- [ ] 5.2 Tests: agrupación por columna, parseo de detalle, acciones (mock).
- [ ] 5.3 `npm test`, `npm run typecheck`, `orca plugin validate .`, `orca plugin check .` en verde.
- [ ] 5.4 `orca plugin dev reload . --approve …` + smoke: abrir board, ver columnas y lanzar Apply.
