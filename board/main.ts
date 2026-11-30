import type { ChangeSummary } from '../src/protocol.js';

interface ChangeFile {
  path: string;
  content: string;
}

interface ChangeDetail {
  name: string;
  files: ChangeFile[];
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
  .detail { position: fixed; inset: 0 0 0 auto; width: 42vw; min-width: 320px; background: var(--orca-background, #111); border-left: 1px solid var(--orca-border, #333); display: flex; flex-direction: column; transform: translateX(100%); transition: transform .15s; }
  .detail.open { transform: translateX(0); }
  .detail-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--orca-border, #333); }
  .detail-tabs { display: flex; gap: 6px; flex-wrap: wrap; padding: 8px 12px; }
  .detail pre { flex: 1; overflow: auto; margin: 0; padding: 12px; font-size: 12px; white-space: pre-wrap; }
  .empty { font-size: 12px; opacity: .6; padding: 8px; }
`;

function card(change: ChangeSummary, onOpen: (name: string) => void): HTMLElement {
  const node = el('div', 'card');
  node.append(el('div', 'card-name', change.name));
  const meta = el('div', 'card-meta', `${change.checked}/${change.total} · ${change.status}`);
  node.append(meta);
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

async function openDetail(name: string, panel: HTMLElement, body: HTMLElement): Promise<void> {
  panel.classList.add('open');
  const detail = await request<ChangeDetail>('changes.detail', { name });
  const head = panel.querySelector('.detail-head');
  if (head) {
    (head.querySelector('span') as HTMLElement).textContent = name;
  }
  const tabs = panel.querySelector('.detail-tabs');
  const pre = panel.querySelector('pre');
  if (!tabs || !pre || !body) {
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

function renderLayout(): { board: HTMLElement; detail: HTMLElement; detailBody: HTMLElement } {
  document.body.replaceChildren();
  document.head.append(style);

  const app = el('div', 'board-app');
  const head = el('div', 'board-head');
  head.append(el('h1', undefined, 'Ancleto board'));
  const refresh = el('button', undefined, 'Refrescar');
  refresh.addEventListener('click', () => void refreshBoard(board));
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
  const tabs = el('div', 'detail-tabs');
  const pre = el('pre');
  detail.append(tabs, pre);
  app.append(detail);

  document.body.append(app);
  return { board, detail, detailBody: pre };
}

let boardRef: HTMLElement | null = null;
let detailRef: HTMLElement | null = null;
let detailBodyRef: HTMLElement | null = null;

async function refreshBoard(board: HTMLElement): Promise<void> {
  const changes = await request<ChangeSummary[]>('changes.list');
  board.replaceChildren();
  for (const column of COLUMNS) {
    const col = el('div', 'col');
    const items = changes.filter((change) => change.status === column.key);
    const head = el('div', 'col-head');
    head.append(el('span', undefined, column.label), el('span', undefined, String(items.length)));
    col.append(head);
    const body = el('div', 'col-body');
    if (column.key === 'archived') {
      body.style.display = 'none';
      head.style.cursor = 'pointer';
      head.addEventListener('click', () => {
        body.style.display = body.style.display === 'none' ? 'flex' : 'none';
      });
    }
    if (items.length === 0) {
      body.append(el('div', 'empty', '—'));
    }
    for (const change of items) {
      body.append(
        card(change, (name) => {
          if (detailRef && detailBodyRef) {
            void openDetail(name, detailRef, detailBodyRef);
          }
        }),
      );
    }
    col.append(body);
    board.append(col);
  }
}

function boot(): void {
  const layout = renderLayout();
  boardRef = layout.board;
  detailRef = layout.detail;
  detailBodyRef = layout.detailBody;
  orca.plugin.on('state.changed', () => {
    if (boardRef) {
      void refreshBoard(boardRef);
    }
  });
  void refreshBoard(layout.board);
}

boot();
