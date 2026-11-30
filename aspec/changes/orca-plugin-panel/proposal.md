# Proposal: Panel de sidebar para Ancleto en Orca

## Problem

El plugin `orca-plugin-ancleto` hoy sólo aporta comandos de la palette y ajustes: no hay
visibilidad de los changes ni de las specs dentro de Orca, y cada acción SDD obliga a escribir el
comando a mano. El plugin comunitario **OpenSpec** (`jameslatajan/orca-openspec`) demuestra el
patrón: un **panel en el sidebar** que lista changes con su progreso, un tab de specs, y acciones
que **lanzan un agente** con la orden correcta. La estructura de Ancleto (`aspec/changes/<name>/`
con `tasks.md`, `aspec/specs/<capability>/`) es análoga, así que el patrón aplica directamente.

## Proposed change

Agregar al plugin existente (nuevo change, mismo `orca-plugin.json`):

- `contributes.panels` (`ui: "components"`, `src/panel.tsx`, ícono `flag`) con dos tabs:
  - **Changes**: fila por change de `aspec/changes/` con status y barra de progreso desde
    `tasks.md` (checked/total), filtro por nombre; incluye `aspec/changes/archive/`.
  - **Specs**: lista de `aspec/specs/<capability>/`.
- **Acciones** New / Apply / Verify / Archive / Refresh: lanzan el agente configurado
  (`agent.launch`) en el workspace y le envían `terminal.sendText` con el comando de skill
  (`/cleto-new`, `/cleto-apply <change>`, `/cleto-verify <change>`, `/cleto-archive <change>`)
  cuando está listo. Archive advierte si quedan tasks sin completar.
- **Auto-refresh**: eventos `workspace.changed` y `agent.status.changed` + watcher debounced sobre
  `aspec/`, con protocolo panel↔worker (`plugin.request` / `orca.panels.handle`).
- Nuevas capabilities: `agent:launch`, `agent:read`, `terminal:read`, `workspace:write` (además de
  las actuales). Requiere **re-aprobación** del plugin.

## Scope

**In scope**

- Panel components con tabs Changes y Specs, status y progreso desde `tasks.md`.
- Acciones que lanzan el agente y envían el comando de la skill correspondiente.
- Auto-refresh por eventos + watcher.
- Manifest: `panels`, `events`, capabilities nuevas; protocolo tipado panel↔worker.
- Tests (parser de tasks/specs, acciones, status) y `orca plugin validate`.

**Out of scope**

- Board Kanban a pantalla completa (custom editor) — change aditivo siguiente.
- Stores compartidos / multi-repo (OpenSpec stores).
- Workspaces SSH/remotos (limitación; el worker corre en la máquina local).
- Copiar código de OpenSpec (Apache-2.0): se usa sólo como patrón.

## Risks

- **Re-aprobación**: sumar panel + capabilities cambia el nivel de acceso; Orca pedirá aprobar de
  nuevo. Esperado y documentado.
- **Parser de `tasks.md`**: formatos variables (paths, checkboxes). Mitigación: parser tolerante con
  tests sobre los changes reales del repo.
- **Agent launch fragile**: el agente puede no estar listo o no tener las skills instaladas.
  Mitigación: esperar readiness, verificar con `ancleto`/config, notificar si falla.
- **Watcher**: muchos eventos en repos grandes. Mitigación: debounce (~300 ms) y watch acotado a
  `aspec/`.
- **Versión de Orca**: panel components + eventos + agent.launch validan en 1.4.253 (probado); si
  algún método nuevo se usa, subir `engines.orca` y guardar con `orca.host.has`.

## Decisiones

- **memory_key:** orca-plugin-panel-components
  **Elección:** panel `ui: "components"` (TSX, sin build; Orca lo transpila).
  **Descartado:** panel HTML con DOM plano.
  **Justificación:** el panel se integra al tema/controles de Orca y separa lógica (worker) de vista;
  es el patrón de OpenSpec y de `hello-tsx`.
  **Refs:** Orca plugin-authoring (Panels, components); `jameslatajan/orca-openspec` (referencia)
  **Estado:** propuesto

- **memory_key:** orca-plugin-panel-agent-actions
  **Elección:** New/Apply/Verify/Archive lanzan el agente (`agent.launch`) y le envían
  `/cleto-<paso> <change>` por `terminal.sendText`.
  **Descartado:** ejecutar el flujo desde el worker directamente.
  **Justificación:** el SDD de Ancleto vive en skills del agente, no en el CLI; el agente es quien
  corre el flujo. Mismo patrón que OpenSpec.
  **Refs:** `@ancleto/spec` (skills/commands); Orca host API (`agent.launch`, `terminal.sendText`)
  **Estado:** propuesto

- **memory_key:** orca-plugin-panel-status-model
  **Elección:** status derivado de `tasks.md` + carpeta archive (Planning / Not started / In
  progress / Ready to archive / Archived).
  **Descartado:** un estado propio persistido por el plugin.
  **Justificación:** el filesystem es la fuente de verdad; evita divergencia entre panel y artifacts.
  **Refs:** `aspec/changes/**/tasks.md`; `aspec/changes/archive/`
  **Estado:** propuesto

- **memory_key:** orca-plugin-panel-board-deferred
  **Elección:** board Kanban diferido a un change aditivo.
  **Descartado:** incluir sidebar + board en el mismo change.
  **Justificación:** menor superficie; el sidebar entrega el valor principal y el board se agrega
  como custom editor después.
  **Refs:** `jameslatajan/orca-openspec` (board)
  **Estado:** propuesto

## Success criteria

- El panel aparece en el sidebar de Orca y lista los changes de `aspec/changes/` con status y
  progreso correctos.
- El tab Specs lista `aspec/specs/` y filtra por nombre.
- Apply/Verify/Archive lanzan el agente y envían el comando de la skill; Archive avisa si quedan tasks.
- El panel se refresca tras cambiar de workspace, editar artifacts o terminar un agente.
- `orca plugin validate .` pasa y los tests del parser/acciones están en verde.
