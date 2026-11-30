# Tasks: Retirar la app experimental y resetear el repo hacia el plugin de Orca

> Change de una sola pasada: su propio directorio se borra en la Fase 2 y se restaura en
> la Fase 4 para poder archivarlo. El registro íntegro queda igual en el historial de git.
> No hay delta specs: este change elimina comportamiento, no especifica uno nuevo.

## Fase 1 — Aseguramiento

- [x] 1.1 Confirmar que `HEAD` (`6f1d187`) == `origin/main` y que los tags `v0.0.1…v0.1.1` están en `origin`.
- [x] 1.2 Snapshot de este change fuera del repo: `cp -r aspec/changes/reset-repo-pivote-orca /tmp/anclto-reset-repo-pivote-orca`.
- [x] 1.3 (Opcional) Exportar memoria si se quiere conservar: `ancleto memory export --out /tmp/anclto-memory.json`.

## Fase 2 — Reset

- [x] 2.1 `git rm -rf .` para borrar los 381 archivos trackeados (mantiene `.git/`).
- [x] 2.2 Crear `README.md` vacío (0 bytes).
- [x] 2.3 Reescribir `LICENSE` con el texto estándar MIT (`Copyright (c) 2026 AncletoCEO`).
- [x] 2.4 `git add README.md LICENSE` y commit `chore: reset del repo a README vacío y licencia MIT`.
- [x] 2.5 Reset de memoria: borrar `.ancleto/memory.db`, `.ancleto/memory.db-shm` y `.ancleto/memory.db-wal`.
- [x] 2.6 Limpieza local de ignorados: `git clean -xfd` (`node_modules/`, `target/`, `dist/`, `.cache/`, `.commandcode/`, `src-tauri/{binaries,gen,resources}`, `docs/technical-discovery/`, `packages/*-linux-x64-gnu`).

## Fase 3 — Recrear andamiaje SDD

- [x] 3.1 `ancleto init --tier minimo --lang es --agent opencode` (sin wizard) para recrear `aspec/config.yaml`, `.opencode/`, `AGENTS.md`, `PRODUCT.md`, `.ancletorc` y `.ancleto/`.
- [x] 3.2 Ajustar `PRODUCT.md` y `AGENTS.md` al nuevo producto: wrapper de `@ancleto/spec` para Orca; declarar comandos del proyecto.
- [x] 3.3 Commit `chore(spec): re-inicializar andamiaje SDD en el repo reseteado`.

## Fase 4 — Restaurar y cerrar el change

- [x] 4.1 Restaurar `/tmp/anclto-reset-repo-pivote-orca` a `aspec/changes/reset-repo-pivote-orca/`.
- [x] 4.2 Commit `chore(spec): restaurar change de reset del repo`.
- [x] 4.3 `ancleto specs check` (sin `--change`: no hay delta) y verificar que el árbol final contiene sólo el esqueleto mínimo + andamiaje SDD.
- [x] 4.4 Archivar el change con `ancleto-archive`.
