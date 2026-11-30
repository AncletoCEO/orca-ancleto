# Proposal: Plugin de Orca que expone Ancleto nativamente

## Problem

Después de retirar la app experimental (change archivado `reset-repo-pivote-orca`), el repo
quedó sin vehículo de producto. El producto real — `@ancleto/spec`: skills SDD, memoria MCP y
CLI — vive en npm, pero dentro de Orca no hay una forma nativa de:

- exponer la memoria de Ancleto a los agentes que Orca lanza, y
- ejecutar las operaciones de mantenimiento del CLI (`init`, `status`, `discovery`,
  `memory doctor`, `specs check`) en el workspace activo.

Hoy eso obliga a instalar y configurar todo a mano por host y por agente. Orca ya cubre el
worktree/tabs/Git/agentes; falta el puente hacia Ancleto.

## Proposed change

Publicar Ancleto como plugin de Orca (manifest v2, `execution: trusted-worker`) que:

- Contribuya comandos de la command palette que ejecutan el CLI de Ancleto en el workspace
  activo (`init`, `status`, `discovery`, `memory doctor`, `specs check`). `init` configura la
  memoria MCP del agente elegido.
- Exponga ajustes (CLI, agente por defecto, tier, idioma).
- Documente explícitamente que las **skills SDD** se instalan vía `ancleto` (no vía
  `contributes.skills`, que está reservado en Orca).

El plugin es un **wrapper**: no reimplementa el flujo SDD ni la memoria; delega en
`@ancleto/spec`.

## Scope

**In scope**

- `orca-plugin.json` v2 válido (id, execution, engines, pluginApi, contributions, capabilities).
- Worker (`activate(orca)`) con command bus que resuelve el workspace activo y ejecuta el CLI.
- Configuración de la memoria MCP del agente vía `ancleto init` (no `contributes.mcpServers`,
  reservado en la Orca local 1.4.253; disponible desde 1.4.276).
- Contribución `settings` (CLI, agente, tier, idioma).
- Tests unitarios del worker con un `orca` simulado y validación `orca plugin validate`.
- Publish: topic `orca-plugin`, tag `vX.Y.Z`.

**Out of scope**

- Panel de `aspec/changes` / board visual (change siguiente).
- Hooks de ciclo de vida (`agent.launch.before`, `agent.tool.before`).
- Publicación en el catálogo oficial de Orca.
- Empaquetar las skills como `contributes.skills` (reservado por Orca).
- Instalar el agente o el CLI por nosotros (se asume `@ancleto/spec` disponible o vía `npx`).

## Risks

- **`contributes.skills` reservado**: las skills no viajan en el plugin. Mitigación: se
  documenta que se instalan con `ancleto install`/`init` en el agente que Orca corre.
- **`contributes.mcpServers` reservado en 1.4.253**: la memoria no se registra como MCP del
  plugin. Mitigación: `ancleto init` escribe la config MCP del agente; `mcpServers` queda para
  Orca ≥1.4.276.
- **Host API en Alpha**: se fija `engines.orca >=1.4.253` y se usan guards `orca.host.has` para
  métodos opcionales.
- **CLI vía `npx`**: puede requerir red y ser lento la primera vez. Mitigación: el ajuste `cli`
  permite un binario `ancleto` ya instalado.
- **Workspaces remotos (SSH/WSL)**: `terminal.create` los soporta, pero el CLI debe existir en
  ese host. Se documenta como límite; el worker corre en la máquina de escritorio.
- **`terminal.create` corre en background**: el usuario puede no ver el resultado. Mitigación:
  `notifications.show` al despachar, y títulos de terminal claros.

## Decisiones

- **memory_key:** orca-plugin-execution-profile
  **Elección:** `execution: "trusted-worker"` con `main` (worker Node) y `pluginApi: 1`.
  **Descartado:** `declarative` (no permite comandos con lógica ni `main`).
  **Justificación:** los comandos del wrapper necesitan resolver el workspace y lanzar el CLI;
  los comandos sin `action` requieren worker.
  **Refs:** Orca plugin manifest v2 (execution, main); plugin-authoring
  **Estado:** propuesto

- **memory_key:** orca-plugin-skills-reserved
  **Elección:** no usar `contributes.skills`; instalar skills vía `ancleto`.
  **Descartado:** empaquetar las skills SDD dentro del plugin.
  **Justificación:** Orca reserva `skills` y exige que el arreglo vaya vacío hasta que el
  formato exista; empaquetarlas hoy rompería la validación.
  **Refs:** Orca manifest reference (Reserved contribution points)
  **Estado:** propuesto

- **memory_key:** orca-plugin-mcp-launch
  **Elección:** diferir `contributes.mcpServers`; configurar la memoria con `ancleto init` (ajuste `agent`).
  **Descartado:** declarar `mcpServers` ya mismo (reservado en Orca 1.4.253; exige ≥1.4.276).
  **Justificación:** validar y correr sobre la Orca instalada (1.4.253); `init` escribe la config
  MCP del agente, logrando el mismo efecto sin contribution reservada.
  **Refs:** Orca manifest reference (`mcpServers` Since 1.4.276); `@ancleto/spec` (`ancleto init`)
  **Estado:** propuesto

- **memory_key:** orca-plugin-mvp-scope
  **Elección:** MVP = comandos CLI + settings; mcpServers, panel y hooks diferidos.
  **Descartado:** incluir panel de changes, hooks de guard o mcpServers en el primer release.
  **Justificación:** menor superficie de API Alpha y aprobación más simple; cada uno puede
  sumarse como change aditivo.
  **Refs:** ninguna
  **Estado:** propuesto

## Success criteria

- `orca plugin validate .` pasa y el plugin carga sin errores en Orca 1.4.253.
- `ancleto init` deja la memoria de Ancleto configurada para el agente elegido en el workspace.
- Los comandos abren/ejecutan el CLI de Ancleto en el workspace enfocado y notifican el despacho.
- Los ajustes persisten y el worker los lee con `settings.get`.
- El manifest no declara `contributes.skills` ni pide capabilities que no usa.
