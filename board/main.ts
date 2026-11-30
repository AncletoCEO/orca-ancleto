import type { ChangeSummary } from '../src/protocol.ts';

interface ChangeFile {
  path: string;
  content: string;
}

interface ChangeDetail {
  name: string;
  files: ChangeFile[];
}

interface AspecStatus {
  present: boolean;
  workspace: boolean;
}

const COLUMNS: { key: ChangeSummary['status']; label: string }[] = [
  { key: 'planning', label: 'Planning' },
  { key: 'not-started', label: 'Not started' },
  { key: 'in-progress', label: 'In progress' },
  { key: 'ready', label: 'Ready to archive' },
  { key: 'archived', label: 'Archived' },
];

async function request<T>(name: string, input?: unknown): Promise<T> {
  const result = await orca.plugin.request(name, input as never);
  return result as unknown as T;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

const style = document.createElement('style');
style.textContent = `
  :root { color-scheme: light dark; }
  body { margin: 0; font-family: system-ui, sans-serif; background: var(--orca-background, #111); color: var(--orca-foreground, #eee); }
  .board-app { display: flex; flex-direction: column; height: 100vh; }
  .board-head { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid var(--orca-border, #333); }
  .board-head h1 { font-size: 14px; margin: 0; font-weight: 600; }
  .board-body { flex: 1; display: flex; gap: 12px; padding: 12px; overflow: auto; }
  .col { flex: 0 0 260px; display: flex; flex-direction: column; background: rgba(127,127,127,0.06); border-radius: 8px; }
  .col-head { display: flex; justify-content: space-between; padding: 8px 10px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; opacity: .8; }
  .col-head.toggle { cursor: pointer; }
  .col-body { display: flex; flex-direction: column; gap: 8px; padding: 8px; overflow: auto; }
  .card { background: var(--orca-background, #1b1b1b); border: 1px solid var(--orca-border, #333); border-radius: 8px; padding: 8px 10px; cursor: pointer; }
  .card:hover { border-color: var(--orca-primary, #4c8dff); }
  .card-name { font-size: 13px; font-weight: 600; }
  .card-meta { font-size: 11px; opacity: .7; margin-top: 2px; }
  .bar { height: 4px; border-radius: 2px; background: rgba(127,127,127,.25); margin-top: 6px; overflow: hidden; }
  .bar > span { display: block; height: 100%; background: var(--orca-primary, #4c8dff); }
  .actions { display: flex; gap: 6px; margin-top: 8px; }
  button { font: inherit; font-size: 11px; padding: 3px 8px; border-radius: 6px; border: 1px solid var(--orca-border, #444); background: transparent; color: inherit; cursor: pointer; }
  button:hover { border-color: var(--orca-primary, #4c8dff); }
  .center { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; text-align: center; }
  .center h2 { margin: 0; font-size: 15px; }
  .center p { margin: 0; font-size: 12px; opacity: .75; max-width: 420px; }
  .detail { position: fixed; inset: 0 0 0 auto; width: 42vw; min-width: 320px; background: var(--orca-background, #111); border-left: 1px solid var(--orca-border, #333); display: flex; flex-direction: column; transform: translateX(100%); transition: transform .15s; }
  .detail.open { transform: translateX(0); }
  .detail-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--orca-border, #333); }
  .detail-tabs { display: flex; gap: 6px; flex-wrap: wrap; padding: 8px 12px; }
  .detail pre { flex: 1; overflow: auto; margin: 0; padding: 12px; font-size: 12px; white-space: pre-wrap; }
  .empty { font-size: 12px; opacity: .6; padding: 8px; }
`;

function setupPanel(onInit: () => void): HTMLElement {
  const box = el('div', 'center');
  box.append(el('h2', undefined, 'Sin Ancleto en este workspace'));
  box.append(
    el('p', undefined, 'Inicializá Ancleto para crear aspec/ (flujo SDD + memoria).'),
  );
  const button = el('button', undefined, 'Inicializar Ancleto');
  button.addEventListener('click', onInit);
  box.append(button);
  return box;
}

function notice(text: string): HTMLElement {
  const box = el('div', 'center');
  box.append(el('p', undefined, text));
  return box;
}

function card(change: ChangeSummary, onOpen: (name: string) => void): HTMLElement {
  const node = el('div', 'card');
  node.append(el('div', 'card-name', change.name));
  node.append(el('div', 'card-meta', `${change.checked}/${change.total} · ${change.status}`));
  if (change.nextTask) {
    node.append(el('div', 'card-meta', `next: ${change.nextTask}`));
  }
  const bar = el('div', 'bar');
  const fill = el('span');
  fill.style.width = `${change.total ? Math.round((100 * change.checked) / change.total) : 0}%`;
  bar.append(fill);
  node.append(bar);

  const actions = el('div', 'actions');
  for (const action of ['apply', 'verify', 'archive'] as const) {
    const button = el('button', undefined, action);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      void request('changes.action', { action, change: change.name });
    });
    actions.append(button);
  }
  node.append(actions);
  node.addEventListener('click', () => onOpen(change.name));
  return node;
}

async function openDetail(name: string): Promise<void> {
  if (!detailRef) {
    return;
  }
  detailRef.classList.add('open');
  const head = detailRef.querySelector('.detail-head span');
  if (head) {
    head.textContent = name;
  }
  const detail = await request<ChangeDetail>('changes.detail', { name });
  const tabs = detailRef.querySelector('.detail-tabs');
  const pre = detailRef.querySelector('pre');
  if (!tabs || !pre) {
    return;
  }
  tabs.replaceChildren();
  pre.textContent = '';
  const show = (index: number): void => {
    const file = detail.files[index];
    pre.textContent = file ? file.content : 'Sin contenido.';
  };
  detail.files.forEach((file, index) => {
    const tab = el('button', undefined, file.path);
    tab.addEventListener('click', () => show(index));
    tabs.append(tab);
  });
  show(0);
}

let boardRef: HTMLElement | null = null;
let detailRef: HTMLElement | null = null;

function renderLayout(): { board: HTMLElement } {
  document.body.replaceChildren();
  document.head.append(style);

  const app = el('div', 'board-app');
  const head = el('div', 'board-head');
  head.append(el('h1', undefined, 'Ancleto board'));
  const refresh = el('button', undefined, 'Refrescar');
  refresh.addEventListener('click', () => {
    if (boardRef) {
      void refreshBoard(boardRef);
    }
  });
  head.append(refresh);
  app.append(head);

  const board = el('div', 'board-body');
  app.append(board);

  const detail = el('div', 'detail');
  const detailHead = el('div', 'detail-head');
  detailHead.append(el('span', undefined, 'Detalle'));
  const close = el('button', undefined, 'Cerrar');
  close.addEventListener('click', () => detail.classList.remove('open'));
  detailHead.append(close);
  detail.append(detailHead);
  detail.append(el('div', 'detail-tabs'));
  detail.append(el('pre'));
  app.append(detail);

  document.body.append(app);
  detailRef = detail;
  return { board };
}

async function refreshBoard(board: HTMLElement): Promise<void> {
  board.replaceChildren();

  let status: AspecStatus;
  try {
    status = await request<AspecStatus>('aspec.status');
  } catch (error) {
    board.append(notice(`Error: ${(error as Error).message}`));
    return;
  }

  if (!status.workspace) {
    board.append(notice('Necesitás un workspace enfocado en Orca.'));
    return;
  }
  if (!status.present) {
    board.append(
      setupPanel(() => {
        void request('aspec.init').then(() => refreshBoard(board));
      }),
    );
    return;
  }

  let changes: ChangeSummary[];
  try {
    changes = await request<ChangeSummary[]>('changes.list');
  } catch (error) {
    board.append(notice(`Error: ${(error as Error).message}`));
    return;
  }

  for (const column of COLUMNS) {
    const col = el('div', 'col');
    const items = changes.filter((change) => change.status === column.key);
    const colHead = el('div', 'col-head');
    colHead.append(el('span', undefined, column.label), el('span', undefined, String(items.length)));
    col.append(colHead);
    const body = el('div', 'col-body');
    if (column.key === 'archived' && items.length > 0) {
      body.style.display = 'none';
      colHead.classList.add('toggle');
      colHead.addEventListener('click', () => {
        body.style.display = body.style.display === 'none' ? 'flex' : 'none';
      });
    }
    if (items.length === 0) {
      body.append(el('div', 'empty', '—'));
    }
    for (const change of items) {
      body.append(card(change, (name) => void openDetail(name)));
    }
    col.append(body);
    board.append(col);
  }
}

function boot(): void {
  const layout = renderLayout();
  boardRef = layout.board;
  orca.plugin.on('state.changed', () => {
    if (boardRef) {
      void refreshBoard(boardRef);
    }
  });
  void refreshBoard(layout.board);
}

boot();
