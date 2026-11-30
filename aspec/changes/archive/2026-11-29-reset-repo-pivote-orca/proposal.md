# Proposal: Retirar la app experimental y resetear el repo hacia el plugin de Orca

## Problem

AncletoCode nació como experimento: un workspace de escritorio (Tauri 2 + React 19 +
Rust) que reimplementa lo que Orca ya ofrece — worktrees por tarea, tabs/panes, command
palette, Git, browser, MCP y hooks. El producto defendible **no** es la app sino
`@ancleto/spec` (flujo SDD + memoria), que vive en un paquete npm externo y hoy sólo se
bundlea en `src-tauri/resources/ancleto/package/` (además desactualizado: 0.14.0 frente a
0.43.0 instalado). Sostener la app agrega deuda — Tauri/React/Rust, CI, releases y
obligaciones de compliance por código vendorizado de PandaCode — sin un diferenciador
propio. El vehículo correcto es un plugin de Orca que use `ancleto` nativamente.

## Proposed change

- Retirar la app y **resetear el repo** a un estado mínimo: `README.md` **vacío** y
  `LICENSE` **MIT** como único contenido versionado.
- **Resetear la memoria del proyecto** (`.ancleto/memory.db`, no versionada) para no
  arrastrar decisiones del experimento.
- Recrear el andamiaje mínimo de SDD (`ancleto init`: `aspec/config.yaml`, `.opencode/`,
  `AGENTS.md`, `PRODUCT.md`, `.ancletorc`) para poder continuar el flujo sobre el repo
  limpio.
- Registrar la dirección: el plugin de Orca será un change nuevo sobre el repo reseteado.

El "antes" ya es durable: `HEAD` (`6f1d187`) == `origin/main` y los tags `v0.0.1…v0.1.1`
están publicados en `origin`. Nada del historial se pierde.

## Scope

**In scope**

- Verificar que `HEAD` y los tags están en `origin`.
- Borrar los 381 archivos trackeados salvo `README.md` y `LICENSE`.
- `README.md` vacío (0 bytes) y `LICENSE` reescrita a MIT.
- Reset de `.ancleto/memory.db` (y `-shm`/`-wal`).
- Limpieza local de artefactos ignorados (`node_modules/`, `target/`, `dist/`,
  `.cache/`, `.commandcode/`, `src-tauri/{binaries,gen,resources}`,
  `docs/technical-discovery/`, `packages/*-linux-x64-gnu`).
- Recrear el andamiaje SDD y restaurar este change para poder archivarlo.

**Out of scope**

- Construir el plugin de Orca (manifest v2, worker, MCP, comandos, panel): va en el
  change `orca-plugin-ancleto`.
- Publicar el plugin en el catálogo de Orca.
- Migrar datos, releases ni usuarios de la app.

## Risks

- **Auto-referencia**: el reset borra `aspec/` incluido este change. Mitigación: snapshot
  a `/tmp` antes del `git rm` y restauración tras `ancleto init`.
- **Pérdida de memoria local**: `.ancleto/memory.db` no está en git; si se quiere
  conservar, exportar antes con `ancleto memory export`. Se acepta su pérdida por pedido.
- **Relicense AGPL → MIT**: el historial conserva commits bajo AGPL; el contenido nuevo
  queda MIT. Todo el código derivado de PandaCode se borra, así que no arrastra avisos de
  terceros hacia el árbol nuevo.
- **Re-init interactivo**: `ancleto init` puede pedir TTY; se ejecuta con flags
  (`--tier`, `--lang`, `--agent`) para evitar el wizard.
- **Tags fuera de origin**: verificado; están publicados.

## Decisiones

- **memory_key:** repo-reset-orca-plugin
  **Elección:** reset total del repo a `README.md` vacío + `LICENSE` MIT, con pivote a un
  plugin de Orca.
  **Descartado:** congelar la app; mantener un monorepo con la app viva.
  **Justificación:** la app duplica Orca y no es el producto; `@ancleto/spec` vive en npm
  y sobrevive al borrado; el historial queda tagueado y navegable.
  **Refs:** tags `v0.1.1`; `@ancleto/spec` (paquete externo)
  **Estado:** propuesto

- **memory_key:** memoria-reset-en-pivote
  **Elección:** resetear `.ancleto/memory.db` en vez de conservarla y superseder las
  decisiones de la app.
  **Descartado:** conservar la DB y superseder los nodos viejos.
  **Justificación:** pedido explícito; la DB no está versionada y arrastra ruido del
  experimento.
  **Refs:** ninguna
  **Estado:** propuesto

- **memory_key:** licencia-repo-mit
  **Elección:** relicenciar el repo a MIT.
  **Descartado:** mantener `AGPL-3.0-only`.
  **Justificación:** el contenido nuevo es un wrapper sobre `@ancleto/spec` (MIT) dentro
  del ecosistema de Orca (MIT); todo el código AGPL/PandaCode se borra.
  **Refs:** `LICENSE` (AGPL al momento de esta decisión)
  **Estado:** propuesto

- **memory_key:** readme-reset-vacio
  **Elección:** `README.md` vacío (0 bytes).
  **Descartado:** README lápida con punteros a `@ancleto/spec` y al plugin.
  **Justificación:** pedido explícito; el repo queda como lienzo limpio.
  **Refs:** ninguna
  **Estado:** propuesto

## Success criteria

- El árbol versionado queda con `README.md` (0 bytes) y `LICENSE` (MIT) como único
  contenido del commit de reset.
- `origin/main` y los tags `v0.0.1…v0.1.1` siguen intactos y recuperables.
- `.ancleto/memory.db` queda vacío/recreado (sin nodos del experimento).
- El andamiaje SDD vuelve a funcionar y este change puede verificarse y archivarse.
- No queda en el árbol ningún archivo de la app ni código vendorizado de PandaCode.
