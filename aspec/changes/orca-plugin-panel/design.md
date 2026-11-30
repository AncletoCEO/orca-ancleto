# Design: Panel de sidebar para Ancleto

## Arquitectura

```
Orca sidebar (panel components)         Worker (Node, trusted)
src/panel.tsx  ──plugin.request──▶      src/worker.ts
               ◀──panels.post────       ├─ src/aspec.ts   (lee aspec/changes)
                                        ├─ src/specs.ts   (lee aspec/specs)
                                        ├─ watcher aspec/ (debounced)
                                        └─ agent.launch + terminal.sendText
```

- El **panel** es sólo vista: pide estado al worker y ejecuta acciones; nunca toca el filesystem.
- El **worker** lee el filesystem, mantiene el modelo y lanza agentes.
- El contrato se declara en `src/protocol.ts` y lo tipan ambos lados (`orca` module augmentation).

## Modelo de status (desde `tasks.md`)

| Condición | Status |
|---|---|
| carpeta bajo `aspec/changes/archive/` | Archived |
| no existe `tasks.md` | Planning |
| 0/N checkboxes marcados | Not started |
| 1..N-1 marcados | In progress |
| N/N marcados | Ready to archive |

Progreso = `checked / total`. Se ignora el texto de las tareas salvo para el "next task" (primer
`- [ ]`).

## Manifest (adiciones al existente)

```json
"capabilities": [
  { "kind": "workspace:read" },
  { "kind": "terminal:send" },
  { "kind": "notifications:show" },
  { "kind": "settings:own" },
  { "kind": "agent:launch" },
  { "kind": "agent:read" },
  { "kind": "terminal:read" },
  { "kind": "workspace:write" }
],
"contributes": {
  "panels": [
    { "id": "ancleto", "title": "Ancleto", "icon": "flag", "entry": "src/panel.tsx", "ui": "components" }
  ],
  "events": [ { "on": "workspace.changed" }, { "on": "agent.status.changed" } ]
}
```

Validado en Orca 1.4.253 (panel components + eventos + agent.launch). El `main` sigue siendo
`src/main.ts` (worker), que ahora también registra `orca.panels.handle(...)`.

## Acciones (agent.launch)

```
New      → agent.launch(agent) → sendText('/cleto-new')          (o /cleto-propose)
Apply    → agent.launch(agent) → sendText('/cleto-apply <change>')
Verify   → agent.launch(agent) → sendText('/cleto-verify <change>')
Archive  → (confirm; warn si tasks incompletas) → sendText('/cleto-archive <change>')
Refresh  → worker.refresh() → panels.post('state.changed')
```

Readiness: `terminal.read` hasta que el agente muestre su prompt (heurística + timeout). Si el
agente no tiene las skills `/cleto-*` (no corrió `ancleto init`), notificar y ofrecer Init.

## Auto-refresh

- `workspace.changed` → re-resolver path y re-listar.
- `agent.status.changed` (`done`) del agente lanzado por el panel → refrescar.
- Watcher `fs.watch` recursivo sobre `aspec/` con debounce 300 ms.
- El panel escucha `state.changed` y redibuja; `plugin.request('changes.list')` al montar.

## Límites / consideraciones

- **Layout**: hoy el plugin vive en la raíz del repo, así que el install incluiría `aspec/` y
  `.opencode/`. Para un paquete limpio conviene mover el plugin a un subdirectorio y publicar vía
  catálogo (`source.path`), o usar un repo dedicado. Se decide antes de publicar.
- **Symlinks**: `orca plugin inspect` rechaza symlinks; `.opencode/node_modules` (local, gitignored)
  los tiene, pero no se commitea.
- **SSH/remoto**: el worker corre local; el agente puede estar en el workspace remoto. Se documenta
  como limitación inicial.
- **Referencia**: `jameslatajan/orca-openspec` (Apache-2.0) se usa como patrón, sin copiar código.

## Alternativas descartadas

- Ejecutar `ancleto` CLI desde el worker para cada paso: el flujo SDD son skills del agente, no
  comandos del CLI.
- Board Kanban en este change: se difiere a un custom editor aditivo.
- Panel HTML: peor integración de tema/controles que `components`.
