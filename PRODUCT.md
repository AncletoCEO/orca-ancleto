# Product Context - ancleto-orca-plugin

> **This file is EXTENSIBLE and will never be replaced by @ancleto/spec**
>
> Fill in the sections according to your product/project. AI agents read this file to understand product-specific context.

## Project Type

- Plugin de **Orca** (manifest v2) que envuelve `@ancleto/spec` para usar el flujo SDD y
  la memoria de Ancleto dentro de Orca. No hay app de escritorio propia: Orca provee
  worktrees, tabs, Git y agentes; este repo aporta el wrapper de Ancleto.

---

## Tech Stack

- **Runtime**: Node.js >=24.x (worker del plugin, out-of-process)
- **Language**: TypeScript en modo estricto
- **Plugin API**: Orca `manifestVersion: 2`, `execution: trusted-worker`
- **Producto base**: `@ancleto/spec` (npm) — CLI + memoria MCP
- **Testing**: Node Test Runner (se declara con el scaffold)
- **Infra / CI/CD**: GitHub (topic `orca-plugin`, tags `vX.Y.Z`)

---

## AI Memory (.ancleto/memory.db)

- **Repository App ID**: ancleto.orc-plugin
- **Scope**: `project:ancleto-orca-plugin`

> Usage and recovery contract: see the `LOCKED: memory-protocol` block in `AGENTS.md`. Memory lives in `.ancleto/memory.db` (SQLite + FTS5) and never leaves the repo.

---

## Azure DevOps (Optional)

_Fill in ONLY if this project uses Azure DevOps for Work Items._

- **Organization URL**: https://dev.azure.com/your-org
- **Team Project**: YourProject

**Work item fetch command (single-line CLI execution):**

```bash
ORG=$(grep -Eim1 '\*\*(Organization URL|Organization)\*\*:' PRODUCT.md | grep -oE 'https?://[^ `"]+') && \
az boards work-item show --id <id> --org "$ORG" --expand none --fields System.Id,System.Title,System.WorkItemType,System.TeamProject,System.State,System.Description,Microsoft.VSTS.Common.AcceptanceCriteria \
 | sed 's/\\r\\n/\n/g; s/\\n/\n/g; s/<[^>]*>//g; s/&nbsp;/ /g; s/&quot;/"/g; s/&lt;/</g; s/&gt;/>/g; s/&amp;/\&/g' \
 | fold -s -w 200
```

- **Required inputs**: `id` + `org` (leído del campo `Organization URL` por `grep`). No pasar
  `--project` (falla).
- `--expand none --fields` es obligatorio (el default `--expand all` trae el work item completo).
- `sed` + `fold` no son cosméticos: `System.Description` llega en una sola línea HTML de hasta
  70k chars y el runtime trunca a 2k sin ellos.
- Setup: `az extension add --name azure-devops`; alcanza con `az login`.

---

## Project Structure

```text
orca-plugin.json     # manifest v2 de Orca
src/                 # código del worker (Node)
dist/main.mjs        # worker compilado
panel/               # panel opcional (sandboxed-ui)
aspec/
  config.yaml
  changes/
```

> El scaffold del plugin se crea en el change `orca-plugin-ancleto`.

---

## Critical Files & Guardrails

**Take special care when modifying:**

- `orca-plugin.json`: manifest; un cambio inválido rompe la instalación. Menor privilegio en
  `execution` y `capabilities`.
- `src/main.mjs` / worker: no persistir secretos ni claves; no hardcodear rutas absolutas.
- Contrato con `@ancleto/spec`: no duplicar sus skills; `contributes.skills` está **reservado**
  en Orca, así que las skills se instalan vía `ancleto`.

**Avoid:**

- Pedir capabilities que el plugin no usa.
- Reintroducir código o artefactos de la app de escritorio retirada.

---

## Project Commands

Comandos declarados (se corren antes de cerrar una tarea):

- **Tests**: `npm test`
- **Typecheck**: `npm run typecheck`

- **Contrato del CLI** (solo al actualizar `@ancleto/spec`): `npm run test:contract`
  (requiere red; ejecuta el CLI pinneado y verifica sus subcomandos/flags).
- **Format check**: `not-configured` (el proyecto no declara formatter).
- **Manifest/panel**: `npm run validate` y `npm run check` requieren el CLI `orca` en el
  `PATH` (ver README); no son obligatorios si no está disponible.

<!-- LOCKED: test-block -->
Contexto gestionado por @ancleto/spec — no editar: se re-aplica en cada actualizacion.
<!-- /LOCKED: test-block -->
