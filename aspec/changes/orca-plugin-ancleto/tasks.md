# Tasks: Plugin de Orca que expone Ancleto nativamente

## Fase 1 — Scaffold del plugin

- [x] 1.1 Crear `package.json` (ESM, `@ancleto/spec` como peer/dep, scripts `test`, `typecheck`, `validate`).
- [x] 1.2 Crear `tsconfig.json` en modo estricto.
- [x] 1.3 Escribir `orca-plugin.json` v2: `id: "ancleto-sdd"` (no empieza con `orca-`), `manifestVersion: 2`, `execution: "trusted-worker"`, `pluginApi: 1`, `engines.orca: ">=1.4.276"`, `main: "dist/main.mjs"`.
- [x] 1.4 Agregar `icon` 128×128 PNG y `license: "MIT"` en el manifest.
- [x] 1.5 Declarar `capabilities`: `workspace:read`, `terminal:send`, `notifications:show`, `settings:own` (ninguna extra).

## Fase 2 — Worker y command bus

- [x] 2.1 Implementar `src/main.ts` con `export default async function activate(orca: OrcaWorkerApi)`.
- [x] 2.2 Registrar comandos `ancleto.init`, `ancleto.status`, `ancleto.discovery`, `ancleto.memoryDoctor`, `ancleto.specsCheck` con `orca.commands.register`.
- [x] 2.3 Resolver el workspace activo con `workspace.readContext` y su `path` con `workspace.list` (guard `orca.host.has`).
- [x] 2.4 Implementar el runner: `init`/`discovery`/`memoryDoctor`/`specsCheck` vía `terminal.create` con el CLI configurado; `status` vía `node:child_process` + `notifications.show`.
- [x] 2.5 Manejar errores: sin workspace enfocado, CLI ausente o fallo → `notifications.show` con el motivo; nunca lanzar sin capturar.
- [x] 2.6 Alinear los `id` de `contributes.commands` con los registrados en el worker.

## Fase 3 — Memoria del agente (MCP)

- [x] 3.1 `ancleto.init` pasa `--agent/--tier/--lang` desde settings; `ancleto init` escribe la config MCP del agente (no se declara `contributes.mcpServers`, reservado en Orca 1.4.253).
- [x] 3.2 Documentar en `PLUGIN.md` que la memoria se configura vía `ancleto init` y que `mcpServers` queda para Orca ≥1.4.276.

## Fase 4 — Settings

- [x] 4.1 Declarar `contributes.settings`: `cli` (string, default `npx -y -p @ancleto/spec ancleto`), `agent` (enum), `tier` (enum `normal|minimo|gratis`), `lang` (enum `auto|es|en|pt`).
- [x] 4.2 Leer los settings en el worker con `settings.get` y aplicarlos al comando.
- [x] 4.3 Documentar en el README que las skills SDD se instalan con `ancleto`, no con el plugin.

## Fase 5 — Tests y validación

- [x] 5.1 Tests unitarios del worker con un `orca` simulado: comando correcto por acción, sin workspace, CLI ausente.
- [x] 5.2 `orca plugin validate .` en verde (manifest, archivos, llamadas host declaradas).
- [ ] 5.3 `orca plugin dev load .` carga el plugin; smoke manual de un comando (requiere aprobar el plugin en la app de Orca).
- [x] 5.4 Verificar que el manifest no declara `contributes.skills` ni capabilities sin uso.

## Fase 6 — Publicación (listado en orca.dev/plugins)

> No hay formulario ni upload: Orca descubre plugins desde repos **públicos** de GitHub con el
> topic `orca-plugin`. El publisher se deriva del owner del repo.

- [ ] 6.1 Confirmar el layout y los límites: plugin en la **raíz** del repo (para listado por topic)
  y paquete dentro de **2000 archivos / 50 MiB** (excluye `.git`, `.orca`, `node_modules`).
  Chequear que `aspec/`, `.opencode/` y `AGENTS.md` no inflen el install; si no, mover el plugin a un
  subdirectorio y publicar vía **catálogo** (`source.path`) en vez de topic.
  ```sh
  du -sh . --exclude=.git --exclude=.orca --exclude=node_modules
  find . -type f -not -path './.git/*' -not -path './.orca/*' -not -path '*/node_modules/*' | wc -l
  ```
- [ ] 6.2 Verificar que el repo es **público** y que cumple la listing policy de Orca (arranca por
  ser gratis de instalar y usar).
- [ ] 6.3 `orca plugin validate .` en verde, y pushear a `main`.
  ```sh
  orca plugin validate .
  git push origin main
  ```
- [ ] 6.4 Bumpear `version` en `orca-plugin.json`, commitear y taggear **ese** commit (`vX.Y.Z` debe
  coincidir con `version`), y pushear tag.
  ```sh
  git add orca-plugin.json && git commit -m "chore(release): 0.1.0"
  git tag -a v0.1.0 -m v0.1.0
  git push origin main v0.1.0
  ```
- [ ] 6.5 Agregar el topic `orca-plugin` al repo.
  ```sh
  gh repo edit AncletoCEO/AncletoCode --add-topic orca-plugin
  ```
- [ ] 6.6 Verificar el listado (normalmente ~1 h) y la página de estado del repo para ver qué
  corregir si no aparece: `https://orca.dev/plugins/AncletoCEO/AncletoCode`.
