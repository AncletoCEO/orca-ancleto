# Plugin de Orca · Ancleto SDD

Plugin de Orca que expone `@ancleto/spec`: panel de changes/specs, board Kanban, comandos SDD y memoria.

## Instalar

```sh
orca plugin install AncletoCEO/orca-ancleto
```

Necesita Orca `>=1.4.253`. Te muestra los permisos y pide aprobación.

## Qué aporta

- **Panel `Ancleto`** (sidebar, `ui: "components"`):
  - Tab **Changes**: fila por change de `aspec/changes/` con status y progreso (`checked/total`)
    desde `tasks.md`, incluido `aspec/changes/archive/`.
  - Tab **Specs**: lista de `aspec/specs/<capability>/`.
  - Acciones **New / Apply / Verify / Archive** que lanzan el agente configurado y le envían
    `/cleto-new`, `/cleto-apply <change>`, `/cleto-verify <change>` o `/cleto-archive <change>`.
  - Auto-refresh por eventos (`workspace.changed`, `agent.status.changed`) y watcher de `aspec/`.
- **Board Kanban** (`board/main.ts`, custom editor `.ancleto`): columnas Planning / Not started /
  In progress / Ready to archive / Archived (colapsada), cards con progreso y próxima tarea, detalle
  por change y acciones. Se abre con `Ancleto: abrir board` (crea `aspec/board.ancleto`).
- **Comandos**: `init`, `status`, `discovery`, `memory doctor`, `specs check`, `abrir board` en el
  workspace activo.
- **Settings**: `cli`, `agent`, `tier`, `lang`.

## Memoria

`contributes.mcpServers` está **reservado** en Orca 1.4.253 (disponible desde 1.4.276). La memoria
se configura con `ancleto init`, que escribe el MCP del agente elegido.

## Skills

Las skills SDD (`/cleto-*`) **no** viajan en el plugin (`contributes.skills` reservado). Se instalan
en el agente con `ancleto install`/`init`. Las acciones del panel asumen que el agente las tiene.

## Permisos

`workspace:read`, `workspace:write`, `terminal:send`, `terminal:read`, `notifications:show`,
`settings:own`, `agent:launch`, `agent:read`. Al agregar panel/board/eventos/capabilities, Orca pide
**re-aprobar**.

## Desarrollo

```sh
npm install
orca plugin types .      # tipos de Orca en .orca/ (necesario para `npm run typecheck`)
npm test                 # upstream: node --test
npm run typecheck        # tsc (incluye panel.tsx)
npm run validate         # orca plugin validate .
npm run check            # orca plugin check . (renderiza el panel)
```

Si `orca` no está en el `PATH`, usá `~/.config/orca/linux-orca-cli-shim/orca`.

### Actualizar `@ancleto/spec`

El CLI está **pinneado** a una versión exacta en dos lugares que deben quedar iguales:
`orca-plugin.json` (setting `cli`) y `src/commands.ts` (`DEFAULT_CLI`). Para actualizar:

1. Bumpear la versión en ambos archivos (`npm test` falla si divergen o si dejan de estar pinneados).
2. `npm test` — contrato estático: pin exacto y consistencia entre los dos defaults.
3. `npm run test:contract` — ejecuta el CLI pinneado y verifica que exponga `init`
   (`--tier/--lang/--agent`), `discovery`, `specs check`, `memory status` y `memory doctor`.
4. `npm run typecheck` y, si hay `orca`: `npm run validate` / `npm run check`.
5. Revisar a mano skills/comandos `/cleto-*` y el layout `aspec/{changes,specs}`.
