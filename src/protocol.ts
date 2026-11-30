export type ChangeStatus = 'planning' | 'not-started' | 'in-progress' | 'ready' | 'archived';

export type ActionId = 'new' | 'apply' | 'verify' | 'archive';

export interface ChangeSummary {
  name: string;
  status: ChangeStatus;
  total: number;
  checked: number;
  nextTask?: string;
  archived: boolean;
}

export interface PanelState {
  changes: ChangeSummary[];
  specs: string[];
  error?: string;
}
