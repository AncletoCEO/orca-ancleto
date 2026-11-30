# Proposal: Preparar y publicar el plugin de Orca

## Problem

Para listar el plugin en `orca.dev/plugins` el paquete tiene que estar limpio y versionado. Hoy:

- El plugin vive en la **raíz** del repo y el install de Orca copia todo lo commiteado salvo `.git`,
  así que incluiría `aspec/` (artefactos SDD) y `.opencode/` (63 archivos). Peor: `.opencode/opencode.json`
  contiene **rutas absolutas del maintainer** (`/home/tendoucurien/...`).
- Los tags `v0.1.0` y `v0.1.1` **ya existen** (release viejo de la app), así que el plugin no puede
  usar `v0.1.0` como tag de release.
- No hay CI que valide el plugin ni pasos de release documentados, y falta el smoke en Windows.

## Proposed change

- **Empaquetado limpio**: sacar el plugin de la raíz hacia un paquete dedicado.
  - Recomendado: **repo propio** `AncletoCEO/orca-ancleto` (solo archivos del plugin).
  - Alternativa: subdir `plugin/` + entrada en un **catálogo** con `source.path`.
  - Este repo conserva `aspec/`, `.opencode/`, `AGENTS.md`, `PRODUCT.md` y `test/` como tooling de
    desarrollo (no se publican).
- **Sin fugas**: el paquete publicado no incluye `.opencode/`, `aspec/`, `test/` ni rutas locales.
- **Versión**: `0.2.0` (continúa tras `v0.1.1`); `orca-plugin.json` y `package.json` alineados.
- **Release**: tag `v0.2.0`, topic `orca-plugin`, verificación del listado, e instrucciones de
  instalación (`orca plugin install …`).
- **Verificación**: `orca plugin types`, `npm test`, `tsc`, `orca plugin validate`, `orca plugin check`
  antes de taggear; checklist de smoke en Windows.
- **Prerequisito**: el board (`orca-plugin-board`) implementado antes de publicar.

## Scope

**In scope**

- Decidir y ejecutar el layout del paquete (repo dedicado o subdir + catálogo).
- Mover archivos del plugin y dejar solo tooling en este repo.
- Alinear versión a `0.2.0`; tag, topic y verificación de listado.
- Runbook de release + checklist de smoke Windows (panel + board + comandos + acciones).
- (Opcional) workflow de CI con lo que sea posible fuera de la app de Orca.

**Out of scope**

- Implementar el board (va en `orca-plugin-board`).
- Catálogo oficial de Orca (primero community por topic).
- Firma de código / notarización.

## Risks

- **Orca CLI en CI**: `orca plugin validate`/`check` dependen del CLI de la app de Orca; puede no
  existir en GitHub Actions. Mitigación: correr tests/`tsc` en CI y `validate`/`check` localmente
  antes del tag; documentar como paso de release.
- **Mover a otro repo**: se pierde el "monorepo" de desarrollo. Mitigación: el repo de desarrollo
  sigue siendo la fuente; el repo del plugin se publica desde el build/packaging.
- **Duplicación de fuente**: si el plugin vive en dos repos. Mitigación: elegir uno como fuente y
  documentar el flujo.
- **Tag reusado**: `v0.1.0` ya existe. Mitigación: `0.2.0`.

## Decisiones

- **memory_key:** plugin-package-layout
  **Elección:** repo dedicado `AncletoCEO/orca-ancleto` con solo el plugin.
  **Descartado:** publicar desde la raíz con `aspec/`/`.opencode/`; subdir `plugin/` + catálogo.
  **Justificación:** install limpio, sin rutas locales ni tooling; el repo actual queda como
  workspace SDD. Mismo modelo que OpenSpec (repo plugin-only).
  **Refs:** Orca plugin-authoring (listing); docs de install
  **Estado:** propuesto

- **memory_key:** plugin-version-scheme
  **Elección:** versión `0.2.0` para el primer release del plugin.
  **Descartado:** reutilizar `v0.1.0`/`v0.1.1` (tags de la app retirada).
  **Justificación:** los tags existen en `origin`; no se reescribe historial.
  **Refs:** tags `v0.1.0`, `v0.1.1`
  **Estado:** propuesto

- **memory_key:** plugin-release-verification
  **Elección:** `validate`/`check` local antes de taggear; CI cubre tests + `tsc`.
  **Descartado:** exigir el CLI de Orca en CI.
  **Justificación:** el CLI forma parte de la app de escritorio y puede no estar disponible en
  runners; el gate de manifest se corre en el release local.
  **Refs:** `orca plugin validate`, `orca plugin check`
  **Estado:** propuesto

## Success criteria

- Existe un paquete publicable con solo archivos del plugin (sin `aspec/`, `.opencode/`, `test/`).
- `orca-plugin.json` y `package.json` en `0.2.0`; tag `v0.2.0` pusheado; topic `orca-plugin` agregado.
- El listado aparece en `https://orca.dev/plugins/<owner>/<repo>`.
- La instalación en Windows funciona y permite probar panel, board y acciones.
- Runbook y checklist de smoke documentados.

## Nota sobre specs

Este change no altera comportamiento de producto (empaquetado, versión y release): no agrega delta
specs. El comportamiento del board se especifica en `orca-plugin-board`.
