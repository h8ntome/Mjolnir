import type { Pool } from 'pg';

import { ownerId } from './config.ts';

export type PermissionModeSetting = 'manual' | 'smart' | 'off';

const smartAutoActions = new Set([
  'NOD_read_source',
  'LOCAL_FILES_READ',
  'LOCAL_FILES_IMPORT',
  'NOD_notification_preferences_update',
  'NOD_ALLOW_FIRST_RUN_SETUP',
]);

export function autoRunInSmart(action: string) {
  return smartAutoActions.has(action);
}

export async function permissionMode(pool: Pick<Pool, 'query'>): Promise<PermissionModeSetting> {
  const result = await pool.query<{ permission_mode: string }>(
    'SELECT permission_mode FROM account_settings WHERE owner_id=$1',
    [ownerId],
  );
  const mode = result.rows[0]?.permission_mode;
  return mode === 'smart' || mode === 'off' ? mode : 'manual';
}
