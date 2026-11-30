export interface WorkspaceSummary {
  id: string;
  name: string;
  path: string;
  branch: string | null;
  hostId: string | null;
}

export interface WorkspaceContext {
  workspaceId?: string;
  branch: string;
  displayName: string;
}

export interface HostApi {
  has(name: string): boolean;
  call<T = unknown>(name: string, params?: unknown): Promise<T>;
}

export interface CommandRegistry {
  register(
    id: string,
    handler: (args: unknown, ctx: { signal: AbortSignal }) => unknown,
  ): { dispose(): void };
}

export interface PanelsApi {
  handle(
    name: string,
    handler: (input: unknown, ctx: { signal: AbortSignal }) => unknown,
  ): { dispose(): void };
  post(name: string, payload: unknown): void;
}

export interface EventsApi {
  on(name: string, handler: (payload: unknown) => unknown): { dispose(): void };
}

export interface OrcaWorkerApi {
  api: { major: number; minor: number };
  host: HostApi;
  commands: CommandRegistry;
  panels?: PanelsApi;
  events?: EventsApi;
  log(message: string): void;
}

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface Deps {
  run(bin: string, args: string[], cwd: string): Promise<RunResult>;
  notify(title: string, body?: string): Promise<void>;
}
