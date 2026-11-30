import {
  atom,
  read,
  set,
  plugin,
  Stack,
  Row,
  Text,
  Heading,
  Input,
  List,
  ListItem,
  IconButton,
  Tabs,
  Tab,
  EmptyState,
  Spinner,
  Toolbar,
  Button,
} from 'orca';
import type { ChangeSummary } from './protocol.ts';

const changes = atom<ChangeSummary[]>([]);
const specs = atom<string[]>([]);
const present = atom<boolean | null>(null);
const loading = atom(true);
const error = atom<string | null>(null);
const filter = atom('');
const tab = atom('changes');
const selected = atom<string | null>(null);

async function load(): Promise<void> {
  try {
    const [nextChanges, nextSpecs, status] = await Promise.all([
      plugin.request('changes.list') as unknown as Promise<ChangeSummary[]>,
      plugin.request('specs.list') as unknown as Promise<string[]>,
      plugin.request('aspec.status') as unknown as Promise<{ present: boolean; workspace: boolean }>,
    ]);
    set(changes, nextChanges);
    set(specs, nextSpecs);
    set(present, status.present);
    set(error, status.workspace ? null : 'Necesitás un workspace enfocado.');
  } catch (caught) {
    set(error, (caught as Error).message);
  } finally {
    set(loading, false);
  }
}

async function act(action: string, change?: string): Promise<void> {
  try {
    await plugin.request('changes.action', { action, ...(change ? { change } : {}) });
  } catch (caught) {
    set(error, (caught as Error).message);
  }
}

async function initialize(): Promise<void> {
  try {
    await plugin.request('aspec.init');
    await load();
  } catch (caught) {
    set(error, (caught as Error).message);
  }
}

export function setup(): void {
  void load();
  plugin.on('state.changed', () => {
    void load();
  });
}

export default function Panel() {
  const list = read(changes);
  const specList = read(specs);
  const query = read(filter).toLowerCase();
  const activeTab = read(tab);
  const current = read(selected);
  const message = read(error);

  if (read(loading)) {
    return (
      <Stack gap="sm">
        <Spinner label="Cargando Ancleto" />
      </Stack>
    );
  }

  if (read(present) === false) {
    return (
      <Stack gap="sm">
        <Heading level={2}>Ancleto</Heading>
        <EmptyState
          title="Sin Ancleto en este workspace"
          description="Inicializá Ancleto para crear aspec/ (SDD + memoria)."
          icon="folder"
        />
        <Toolbar label="Acciones">
          <Button variant="solid" onPress={() => void initialize()}>
            Inicializar Ancleto
          </Button>
        </Toolbar>
        {message ? (
          <Text tone="danger" size="sm">
            {message}
          </Text>
        ) : null}
      </Stack>
    );
  }

  const visibleChanges = list.filter((change) => change.name.toLowerCase().includes(query));
  const visibleSpecs = specList.filter((spec) => spec.toLowerCase().includes(query));

  return (
    <Stack gap="sm">
      <Row justify="between" align="center">
        <Heading level={2}>Ancleto</Heading>
        <IconButton icon="refresh" label="Refrescar" onPress={() => void load()} />
      </Row>

      {message ? (
        <Text tone="danger" size="sm">
          {message}
        </Text>
      ) : null}

      <Input
        label="Filtrar"
        labelHidden
        type="search"
        placeholder="Filtrar…"
        value={read(filter)}
        onChange={(value) => set(filter, value)}
      />

      <Tabs label="Ancleto" value={activeTab} onChange={(value) => set(tab, value)}>
        <Tab value="changes" label={`Changes (${visibleChanges.length})`}>
          {visibleChanges.length === 0 ? (
            <EmptyState title="Sin changes" description="Creá uno con el botón New" icon="folder" />
          ) : (
            <List label="Changes">
              {visibleChanges.map((change) => (
                <ListItem
                  key={change.name}
                  title={change.name}
                  description={`${change.status} · ${change.checked}/${change.total}`}
                  current={current === change.name}
                  onPress={() => set(selected, change.name)}
                />
              ))}
            </List>
          )}
        </Tab>
        <Tab value="specs" label={`Specs (${visibleSpecs.length})`}>
          <List label="Specs">
            {visibleSpecs.map((spec) => (
              <ListItem key={spec} title={spec} />
            ))}
          </List>
        </Tab>
      </Tabs>

      <Toolbar label="Acciones">
        <Button variant="solid" onPress={() => void act('new')}>
          New
        </Button>
        <Button disabled={!current} onPress={() => void act('apply', current ?? undefined)}>
          Apply
        </Button>
        <Button disabled={!current} onPress={() => void act('verify', current ?? undefined)}>
          Verify
        </Button>
        <Button disabled={!current} onPress={() => void act('archive', current ?? undefined)}>
          Archive
        </Button>
      </Toolbar>
    </Stack>
  );
}
