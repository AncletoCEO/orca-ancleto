# Tasks: Panel de sidebar para Ancleto en Orca

> Extiende el plugin existente (`orca-plugin.json`): agrega `panels`, `events`, capabilities y
> acciones. Requiere re-aprobar el plugin al cargarlo.

## Fase 1 — Lectura y modelo (worker)

- [x] 1.1 `src/aspec.ts`: parser de `aspec/changes/*/tasks.md` → total, checked, status (Planning / Not started / In progress / Ready to archive), título y fecha.
- [x] 1.2 Incluir `aspec/changes/archive/*` como status Archived (read-only).
- [x] 1.3 `src/specs.ts`: listar `aspec/specs/<capability>/` (incluye anidados) con filtro por nombre.
- [x] 1.4 Resolver el path del workspace (`workspace.list` a partir de `workspace.readContext`).

## Fase 2 — Protocolo panel↔worker

- [x] 2.1 `src/protocol.ts`: requests `changes.list`, `specs.list`, `refresh` y eventos `state.changed`.
- [x] 2.2 Worker: `orca.panels.handle(...)` para cada request; `orca.panels.post('state.changed', …)` al refrescar.

## Fase 3 — Panel components

- [x] 3.1 `src/panel.tsx`: tabs Changes y Specs, filtro por nombre, barra de progreso checked/total.
- [x] 3.2 Estado "no set up": si no hay `aspec/`, botón que lanza `ancleto init`.
- [x] 3.3 Selección de change y botones contextuales Apply / Verify / Archive (Archive avisa si quedan tasks).
- [x] 3.4 Botón `+` (New) con input de descripción → `/cleto-new` o `/cleto-propose`.

## Fase 4 — Acciones sobre el agente

- [x] 4.1 `agent.launch` con el agente del setting `agent`; `terminal.read` hasta readiness.
- [x] 4.2 `terminal.sendText` con `/cleto-<paso> <change>`; `workspace:write` para mostrar la terminal.
- [x] 4.3 Errores (agente ausente, skills no instaladas) → `notifications.show` sin romper el worker.

## Fase 5 — Auto-refresh

- [x] 5.1 Declarar `events`: `workspace.changed`, `agent.status.changed`.
- [x] 5.2 Watcher debounced (~300 ms) sobre `aspec/`; refrescar y `post` el nuevo estado.
- [x] 5.3 Refrescar al terminar un agente que lanzó el panel.

## Fase 6 — Manifest y verificación

- [x] 6.1 `orca-plugin.json`: agregar `panels` (`ui: "components"`, entry `src/panel.tsx`, icon `flag`), `events`, y capabilities `agent:launch`, `agent:read`, `terminal:read`, `workspace:write`.
- [x] 6.2 Tests: parser de tasks/specs con fixtures reales, derivación de status, acciones (mock de orca).
- [x] 6.3 `npm test`, `npm run typecheck`, `orca plugin validate .` en verde.
- [ ] 6.4 `orca plugin dev load .` + re-aprobar; smoke: el panel lista changes y Apply lanza el agente.

## Fase 7 — Fuera de alcance

- [ ] 7.1 (Diferido) Board Kanban como custom editor `.aspec` en un change aditivo.
