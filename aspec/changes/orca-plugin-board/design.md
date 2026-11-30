# Design: Board Kanban de changes

## Forma

Custom editor de Orca (`contributes.customEditors`) para archivos `.ancleto`:

```
aspec/board.ancleto          # archivo marcador (contenido libre; el board no lo edita)
board/main.ts                # módulo del editor (TS, sin build; Orca transpila)
```

El editor corre en un frame sandboxed (sin Node). Toda la lectura/escritura vive en el **worker**;
el board pide datos con `orca.plugin.request(...)` (permitido en la superficie `editor`).

## Columnas

| Columna | Regla (de `src/aspec.ts`) |
|---|---|
| Planning | `!tasks.md` o `total = 0` |
| Not started | `tasks.md` con 0/N checked |
| In progress | 1..N-1 checked |
| Ready to archive | N/N checked |
| Archived | carpeta bajo `aspec/changes/archive/` (colapsada) |

Cada card: nombre, `checked/total` + barra, próxima tarea (primer `- [ ]`), fecha (mtime).

## Flujo de datos

```
board/main.ts ──plugin.request('changes.list')──▶ worker (src/aspec.ts)
              ──plugin.request('changes.detail',{name})──▶ worker (lee proposal/design/tasks/specs)
              ──plugin.request('changes.action',{action,change})──▶ agent.launch + terminal.sendText
              ◀──plugin.on('state.changed')── worker (watcher aspec/ + eventos)
```

El board no tiene acceso a filesystem ni procesos: sólo al bridge de Orca.

## Manifest (adiciones)

```json
"capabilities": [ /* las actuales */ { "kind": "workspace:write" } ],
"contributes": {
  "customEditors": [
    { "id": "board", "title": "Ancleto board", "extensions": [".ancleto"], "entry": "board/main.ts", "priority": "default" }
  ],
  "newFiles": [
    { "id": "board", "title": "Ancleto board", "extension": ".ancleto", "template": "templates/board.ancleto" }
  ],
  "commands": [
    { "id": "ancleto.openBoard", "title": "Ancleto: abrir board", "when": "workspace" }
  ]
}
```

`ancleto.openBoard` (worker): asegura `aspec/board.ancleto` y llama `editor.open({ workspaceId, path })`
(capability `workspace:write`).

## Detalle del change

Panel lateral dentro del board con tabs `proposal / design / tasks / specs`; el texto viene de
`changes.detail` y se renderiza como texto formateado (Markdown). "Editar ↗" puede abrir el archivo
en Orca (`editor.open`) si se quiere; el board en sí es read-only.

## Límites

- Sin drag & drop: el status lo define el filesystem.
- Frame sandboxed: no `fs`; todo por requests al worker.
- Boards grandes: Archived colapsada + "load more" (páginas de ~40).
- `board.ancleto`: por defecto se versiona (no es estado efímero); se puede ignorar por decisión del
  proyecto.

## Alternativas descartadas

- Board en el sidebar: sin ancho para un Kanban.
- Estado propio persistido: divergiría de los artifacts.
- Renderizar el board en el worker: el worker no dibuja; el editor sí.
