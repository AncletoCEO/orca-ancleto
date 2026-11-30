## ADDED Requirements

### Requirement: Manifest de plugin de Orca v2

El plugin SHALL publicarse con un `orca-plugin.json` de `manifestVersion: 2`, `execution:
trusted-worker`, `pluginApi: 1` y un `id` que no empiece con `orca-`, con `engines.orca` igual al
mínimo de todas las contribuciones usadas.

#### Scenario: Manifest válido

- **WHEN** se ejecuta `orca plugin validate .` sobre el plugin
- **THEN** la validación termina con código 0
- **AND** no reporta claves desconocidas, contribuciones fuera del perfil ni `engines.orca` bajo

#### Scenario: Id no reservado

- **WHEN** el manifest declara `id: "ancleto-sdd"`
- **THEN** el plugin puede instalarse desde un repo comunitario
- **AND** el `id` no empieza con `orca-` ni usa un owner reservado

### Requirement: Configuración de memoria del agente

El plugin SHALL habilitar la memoria de Ancleto ejecutando `ancleto init` con el agente configurado,
que escribe la configuración MCP del agente en el workspace. El plugin SHALL NOT declarar
`contributes.mcpServers` mientras Orca lo mantenga reservado (versión local 1.4.253; disponible
desde 1.4.276).

#### Scenario: init configura el MCP del agente

- **WHEN** el usuario ejecuta `Ancleto: inicializar proyecto` con `agent: "opencode"`
- **THEN** el worker lanza `ancleto init --agent opencode ...` en el workspace
- **AND** `ancleto` escribe la configuración MCP de memoria del agente en ese workspace

#### Scenario: Sin contribution reservada

- **WHEN** se inspecciona `orca-plugin.json`
- **THEN** no declara `contributes.mcpServers` ni claves o tokens
- **AND** documenta que la memoria se configura vía `ancleto`

### Requirement: Comandos del CLI en el workspace activo

El plugin SHALL contribuir comandos que ejecuten el CLI de Ancleto en el workspace enfocado,
resolviendo el `workspaceId` con `workspace.readContext` y su ruta con `workspace.list`.

#### Scenario: Comando interactivo

- **WHEN** el usuario ejecuta `Ancleto: inicializar proyecto` con un workspace enfocado
- **THEN** el worker abre una terminal en ese workspace ejecutando el CLI configurado con `init`
- **AND** muestra una notificación de que el comando fue lanzado

#### Scenario: Comando de lectura

- **WHEN** el usuario ejecuta `Ancleto: estado de memoria`
- **THEN** el worker ejecuta el CLI con `memory status` y captura la salida
- **AND** muestra el resultado en una notificación

#### Scenario: Sin workspace enfocado

- **WHEN** no hay workspace enfocado al ejecutar un comando
- **THEN** el worker no lanza el CLI
- **AND** notifica que se necesita un workspace

#### Scenario: CLI ausente

- **WHEN** el CLI configurado no existe o falla
- **THEN** el worker captura el error
- **AND** lo muestra en una notificación sin dejar el worker en estado de error

### Requirement: Ajustes del plugin

El plugin SHALL declarar ajustes para el comando del CLI, el agente por defecto, el tier y el
idioma, y SHALL leerlos con `settings.get` antes de ejecutar un comando.

#### Scenario: Ajuste aplicado

- **WHEN** el usuario cambia el ajuste `cli`
- **THEN** los comandos siguientes usan ese comando en lugar del valor por defecto
- **AND** el cambio persiste entre reinicios de Orca

#### Scenario: Capability declarada

- **WHEN** el manifest declara `contributes.settings`
- **THEN** declara también la capability `settings:own`
- **AND** no pide capabilities que el worker no usa

### Requirement: Skills SDD fuera del plugin

El plugin SHALL NOT declarar `contributes.skills` mientras Orca lo mantenga reservado, y SHALL
documentar que las skills de Ancleto se instalan con `ancleto`.

#### Scenario: Contribución reservada vacía

- **WHEN** se valida el manifest
- **THEN** `contributes.skills` está ausente o vacío
- **AND** la documentación indica que las skills se instalan vía `ancleto`
