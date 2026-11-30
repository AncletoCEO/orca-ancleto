export type ChangeStatus = 'planning' | 'not-started' | 'in-progress' | 'ready' | 'archived';

export type ActionId = 'new' | 'apply' | 'verify' | 'archive';

export interface ChangeSummary {
  name: string;
  status: ChangeStatus;
  total: number;
  checked: number;
  nextTask?: string;
  archived: boolean;
  date?: string;
}

export interface ChangeFile {
  path: string;
  content: string;
}

export interface ChangeDetail {
  name: string;
  files: ChangeFile[];
}

export interface AspecStatus {
  present: boolean;
  workspace: boolean;
}

export interface PanelState {
  changes: ChangeSummary[];
  specs: string[];
  error?: string;
}
