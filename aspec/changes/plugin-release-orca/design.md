# Design: Publicación del plugin de Orca

## Opciones de layout

| Opción | Cómo | Pros | Contras |
|---|---|---|---|
| **A. Repo dedicado** (recomendado) | `AncletoCEO/orca-ancleto` con solo el plugin | install limpio; repo SDD separado; patrón OpenSpec | dos repos; flujo de sync |
| B. Subdir + catálogo | `plugin/` + `source.path` en un catálogo | un repo | requiere catálogo (community) y `source.path`; el topic-listing espera root |
| C. Raíz actual | publicar tal cual | cero trabajo | instala `aspec/`, `.opencode/`, rutas locales |

Se elige **A** por default; B queda como alternativa si se quiere un solo repo.

## Conjunto a publicar (A)

```
orca-plugin.json
package.json / package-lock.json
tsconfig.json
icon.png
PLUGIN.md
LICENSE
src/         (commands.ts, main.ts, panel.tsx, aspec.ts, specs.ts, protocol.ts, types.ts)
board/       (main.ts)   ← del change orca-plugin-board
```

**No** se publica: `aspec/`, `.opencode/`, `test/`, `AGENTS.md`, `PRODUCT.md`, `.ancletorc`, `.orca/`,
`node_modules/`, `package` dev-only.

## Verificación de fuga

```sh
grep -rn "/home/\|/usr/bin/node" <pkg> || echo "sin rutas locales"
find <pkg> -type f | wc -l          # <= 2000
du -sh <pkg>                        # <= 50 MiB
```

## CI (GitHub Actions)

- `npm ci`
- `npm test`
- `npm run typecheck`
- (opcional) `orca plugin validate .` solo si el runner tiene el CLI de Orca; si no, se corre en el
  release local.

El CLI de Orca es parte de la app de escritorio; no asumir disponibilidad en CI.

## Runbook de release

```sh
orca plugin types .        # tipos (gitignored)
npm test
npm run typecheck
orca plugin validate .
orca plugin check .
git add -A && git commit -m "chore(release): 0.2.0"
git tag -a v0.2.0 -m v0.2.0
git push origin main v0.2.0
gh repo edit <owner>/<repo> --add-topic orca-plugin
```

Verificar `https://orca.dev/plugins/<owner>/<repo>` y la página de estado del repo.

## Smoke Windows

- `orca plugin install <owner>/<repo>`; aprobar el nivel de acceso (trusted-worker + capabilities).
- Workspace con `aspec/`: panel Ancleto lista changes con progreso; tab Specs.
- `Ancleto: abrir board`: columnas y Archivados.
- Apply desde panel y board: lanza el agente y escribe `/cleto-apply <change>`.
- Registrar limitaciones: SSH/remoto, agente sin skills `/cleto-*`.

## Sintaxis del board en el paquete

El board (`orca-plugin-board`) agrega `customEditors`/`newFiles`; sus archivos (`board/main.ts`,
`templates/board.ancleto`) entran al conjunto publicado. `aspec/board.ancleto` es del workspace, no
del paquete.

## Alternativas descartadas

- Publicar desde la raíz (C): mete tooling y rutas locales.
- Subdir sin catálogo: el topic-listing no lo descubre.
- `validate` en CI obligatorio: depende del CLI de la app.
