# Design: Reset del repo y pivote a plugin de Orca

## Auto-referencia del change

El reset borra `aspec/`, que contiene este mismo change. Para no perder el registro ni
romper `verify`/`archive`:

1. Antes del `git rm`, copiar `aspec/changes/reset-repo-pivote-orca/` a
   `/tmp/anclto-reset-repo-pivote-orca`.
2. Ejecutar el reset y los commits de la Fase 2.
3. Tras `ancleto init`, restaurar el directorio y commitearlo.

El contenido también queda en el historial aunque se borre; la restauración es para poder
cerrar el ciclo SDD normalmente.

## Licencia

Se pasa de `AGPL-3.0-only` a MIT. El historial conserva commits bajo AGPL y el registro de
la decisión previa (`license-compatibility-pandacode-agpl-0.0.1`); el árbol nuevo no
contiene código derivado de PandaCode porque se borra completo, así que no hereda sus
avisos. El commit de reset queda exactamente en `README.md` + `LICENSE`.

## Memoria

`.ancleto/memory.db` está en `.gitignore` (no versada). El reset es local: se borran
`memory.db`, `-shm` y `-wal`. Si se quiere preservar, `ancleto memory export` antes. La
re-inicialización crea una DB limpia.

## Orden de commits

1. `chore: reset del repo a README vacío y licencia MIT` — sólo `README.md` y `LICENSE`.
2. `chore(spec): re-inicializar andamiaje SDD en el repo reseteado`.
3. `chore(spec): restaurar change de reset del repo`.

Separarlos mantiene el commit de reset mínimo y auditable, como se pidió.

## Plugin de Orca (siguiente change)

Este change no construye el plugin. El change `orca-plugin-ancleto` usará
`manifestVersion: 2`, `execution: trusted-worker` y contribuirá:

- `mcpServers`: servidor `ancleto` (`ancleto mcp`) para memoria nativa en los agentes.
- `commands`: worker que invoca `ancleto new/propose/apply/verify/archive`.
- `settings`: ruta de la CLI, tier, idioma.
- Panel opcional: board de `aspec/changes`.

`contributes.skills` sigue **reservado** en Orca; las skills se instalan vía `ancleto` en
el agente. Ese condicionamiento se especifica en el change del plugin.

## Specs

Sin `specs/`: el change retira la app y resetea el repo; no introduce comportamiento de
producto que requiera delta. El comportamiento del plugin se especificará en su change.
