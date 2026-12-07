import type { AccountTheme, AccountUser, PermissionMode } from '../../shared/account';

export type AccountTab =
  | 'General'
  | 'Notifications'
  | 'Models'
  | 'Voice & audio'
  | 'Memory'
  | 'Computer use'
  | 'Privacy & data';
export interface AccountControls {
  user: AccountUser;
  theme: AccountTheme;
  usageData: boolean;
  traces?: boolean;
  teamBotsNotified: boolean;
  teamBotsDismissed: boolean;
  permissionMode: PermissionMode;
  saving: boolean;
  onSettings(tab: AccountTab, trigger?: HTMLElement): void;
  onTheme(theme: AccountTheme): Promise<void>;
  onUsageData(usageData: boolean): Promise<void>;
  onTraces(traces: boolean): Promise<void>;
  onPermissionMode(mode: PermissionMode): Promise<void>;
  onTeamBotsNotify(): Promise<void>;
  onTeamBotsDismiss(): Promise<void>;
}
