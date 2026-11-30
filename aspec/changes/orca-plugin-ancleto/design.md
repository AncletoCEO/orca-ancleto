# Design: Plugin de Orca para Ancleto

## Forma del plugin

```
orca-plugin-ancleto/
├── orca-plugin.json      # manifest v2
├── icon.png              # 128×128
├── package.json          # ESM, tests, typecheck
├── tsconfig.json         # strict
├── src/
│   └── main.ts           # worker: activate(orca) + orca.commands.register
└── dist/
    └── main.mjs          # worker compilado (o .ts sin build, engines >=1.4.246)
```

`main` puede ser `.ts` directo (Orca lo transpila sin build desde 1.4.246). Para mantener
simple el MVP se puede apuntar `main: "src/main.ts"` y evitar `dist/`; si se requiere bundling,
compilar a `dist/main.mjs`.

## Manifest (v2)

```json
{
  "manifestVersion": 2,
  "id": "ancleto-sdd",
  "name": "Ancleto SDD",
  "version": "0.1.0",
  "execution": "trusted-worker",
  "pluginApi": 1,
  "engines": { "orca": ">=1.4.253" },
  "main": "src/main.ts",
  "license": "MIT",
  "capabilities": [
    { "kind": "workspace:read" },
    { "kind": "terminal:send" },
    { "kind": "notifications:show" },
    { "kind": "settings:own" }
  ],
  "contributes": {
    "commands": [
      { "id": "ancleto.init", "title": "Ancleto: inicializar proyecto", "when": "workspace" },
      { "id": "ancleto.status", "title": "Ancleto: estado de memoria", "when": "workspace" },
      { "id": "ancleto.discovery", "title": "Ancleto: technical seed", "when": "workspace" },
      { "id": "ancleto.memoryDoctor", "title": "Ancleto: reparar memoria", "when": "workspace" },
      { "id": "ancleto.specsCheck", "title": "Ancleto: validar specs", "when": "workspace" }
    ],
    "settings": [
      { "key": "cli", "title": "Comando del CLI", "type": "string", "default": "npx -y -p @ancleto/spec ancleto" },
      { "key": "agent", "title": "Agente por defecto", "type": "string", "default": "opencode" },
      { "key": "tier", "title": "Tier", "type": "string", "enum": ["normal", "minimo", "gratis"], "default": "minimo" },
      { "key": "lang", "title": "Idioma de artifacts", "type": "string", "enum": ["auto", "es", "en", "pt"], "default": "auto" }
    ]
  }
}
```

Notas de validación:
- `id` **no** puede empezar con `orca-` (reservado al catálogo oficial).
- `publisher` se omite; Orca lo deriva del owner del repo (`ancletoceo`).
- `engines.orca >=1.4.253` (versión instalada y validada). `mcpServers` está **reservado** en
  1.4.253 y aparece recién en 1.4.276, así que el MVP no lo declara.

## Worker

```ts
import type { OrcaWorkerApi } from 'orca/worker'

export default async function activate(orca: OrcaWorkerApi) {
  const run = (cliAction: string) => async () => {
    // 1) workspace activo
    if (!orca.host.has('workspace.readContext')) return
    const ctx = await orca.host.call('workspace.readContext', {})
    if (!ctx?.workspaceId) { await notify(orca, 'Sin workspace enfocado'); return }
    // 2) path del workspace
    const { workspaces } = await orca.host.call('workspace.list', {})
    const ws = workspaces.find((w) => w.id === ctx.workspaceId)
    if (!ws) { await notify(orca, 'No pude resolver el workspace'); return }
    // 3) settings
    const { settings } = await orca.host.call('settings.get', {})
    const cli = String(settings.cli ?? 'npx -y -p @ancleto/spec ancleto')
    // 4) ejecutar
    if (cliAction === 'status') {
      // spawn + notificación con stdout
    } else {
      await orca.host.call('terminal.create', { workspaceId: ws.id, title: `Ancleto ${cliAction}`, command: `${cli} ${cliAction}` })
      await notify(orca, `Ancleto ${cliAction} lanzado`)
    }
  }
  orca.commands.register('ancleto.init', run('init'))
  orca.commands.register('ancleto.status', run('status'))
  orca.commands.register('ancleto.discovery', run('discovery'))
  orca.commands.register('ancleto.memoryDoctor', run('memory doctor'))
  orca.commands.register('ancleto.specsCheck', run('specs check'))
}
```

Detalles:
- `workspace.readContext` devuelve `workspaceId` pero **no** el `path`; el `path` se obtiene de
  `workspace.list` (mismo capability `workspace:read`).
- Comandos interactivos (`init`, `discovery`, `memory doctor`, `specs check`) usan
  `terminal.create` para que el usuario vea el wizard. `status` no es interactivo y se resuelve
  con `notifications.show`.
- `orca.host.has` protege métodos opcionales; si falta, se degrada con notificación.
- `terminal.create` corre en background; la notificación avisa al usuario.

## Memoria MCP

Orca 1.4.253 **reserva** `contributes.mcpServers` (sólo admite arreglo vacío); se habilita desde
1.4.276. Por eso el MVP no lo declara: la memoria se configura con `ancleto init` (comando
`ancleto.init`), que escribe la config MCP del agente elegido (`.opencode/opencode.json`,
`.claude`, etc.) en el workspace. Cuando Orca ≥1.4.276 esté disponible, sumar `mcpServers` es un
change aditivo (no cambia el resto del plugin).

## Límites conocidos

- **Skills**: `contributes.skills` reservado. Las skills SDD se instalan con `ancleto install`/
  `init` en el agente que Orca corre. El plugin no las duplica.
- **Hosts remotos**: el worker corre en la máquina de escritorio; el CLI debe existir en el host
  del workspace para `terminal.create` sobre SSH/WSL.
- **API Alpha**: cambios experimentales (payload de eventos, modelo de worker); por eso el MVP no
  usa eventos ni hooks.

## Alternativas descartadas

- Comandos `declarative` sin worker: no permiten lógica (resolver workspace, leer settings).
- Panel en el MVP: mayor superficie y aprobación; se difiere a un change aditivo.
- `contributes.skills`: imposible hoy (reservado).
- `contributes.mcpServers` en el MVP: reservado en Orca 1.4.253; la memoria va vía `ancleto init`.
