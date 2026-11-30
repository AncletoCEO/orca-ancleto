# Tasks: Preparar y publicar el plugin de Orca

> Prerequisito: `orca-plugin-board` implementado y verificado. Este change no agrega delta specs.

## Fase 1 — Decidir y ejecutar el layout

- [ ] 1.1 Confirmar la opción: repo dedicado `AncletoCEO/orca-ancleto` (recomendado) vs subdir `plugin/` + catálogo.
- [ ] 1.2 Definir la fuente de verdad (este repo) y el flujo de publicación al repo del plugin.
- [ ] 1.3 Identificar el conjunto exacto de archivos del plugin: `orca-plugin.json`, `src/`, `board/`, `icon.png`, `package.json`, `package-lock.json`, `tsconfig.json`, `PLUGIN.md`, `LICENSE`.
- [ ] 1.4 Excluir del paquete: `aspec/`, `.opencode/`, `test/`, `AGENTS.md`, `PRODUCT.md`, `.ancletorc`, `.orca/`, `node_modules/`.

## Fase 2 — Empaquetar

- [ ] 2.1 (Repo dedicado) Crear `AncletoCEO/orca-ancleto`, copiar el conjunto y dejar su propio README/CI.
- [ ] 2.2 (o subdir) Mover a `plugin/` y preparar entrada de catálogo con `source.path`.
- [ ] 2.3 Verificar que el paquete no incluye rutas absolutas (`grep -r "/home/\|/usr/bin/node"`).
- [ ] 2.4 Confirmar límites: ≤2000 archivos y ≤50 MiB.
- [ ] 2.5 Decidir si el `aspec/board.ancleto` se versiona o se ignora (default: versionar en el workspace, no en el paquete).

## Fase 3 — Versión y CI

- [ ] 3.1 Subir `orca-plugin.json` y `package.json` a `0.2.0`.
- [ ] 3.2 Workflow de CI: `npm ci`, `npm test`, `npm run typecheck`. (Opcional: `orca plugin validate` si el runner tiene el CLI.)
- [ ] 3.3 Runbook de release en `PLUGIN.md`/`docs`: `orca plugin types . && npm test && npm run typecheck && orca plugin validate . && orca plugin check .`.

## Fase 4 — Release

- [ ] 4.1 Correr localmente `orca plugin types .`, `npm test`, `npm run typecheck`, `orca plugin validate .`, `orca plugin check .`.
- [ ] 4.2 Commit `chore(release): 0.2.0` en el repo del plugin.
- [ ] 4.3 `git tag -a v0.2.0 -m v0.2.0 && git push origin v0.2.0`.
- [ ] 4.4 `gh repo edit <owner>/<repo> --add-topic orca-plugin`.
- [ ] 4.5 Verificar el listado en `https://orca.dev/plugins/<owner>/<repo>` (~1 h) y la página de estado.

## Fase 5 — Smoke Windows

- [ ] 5.1 `orca plugin install <owner>/<repo>` en Windows; aprobar.
- [ ] 5.2 Abrir un workspace con `aspec/`; verificar panel Ancleto (Changes/Specs, progreso).
- [ ] 5.3 `Ancleto: abrir board`; verificar columnas y Archivados.
- [ ] 5.4 Probar Apply desde panel y board (lanza el agente con `/cleto-apply`).
- [ ] 5.5 Registrar resultados y limitaciones (SSH/remoto, skills no instaladas).
