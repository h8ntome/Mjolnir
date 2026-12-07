import assert from 'node:assert/strict';
import test from 'node:test';
import type { Pool } from 'pg';
import { autoRunInSmart, permissionMode } from '../src/server/permission-modes.ts';

test('smart mode auto-runs only internal actions', () => {
  assert.equal(autoRunInSmart('NOD_read_source'), true);
  assert.equal(autoRunInSmart('LOCAL_FILES_READ'), true);
  assert.equal(autoRunInSmart('LOCAL_FILES_IMPORT'), true);
  assert.equal(autoRunInSmart('NOD_notification_preferences_update'), true);
  assert.equal(autoRunInSmart('NOD_ALLOW_FIRST_RUN_SETUP'), true);
  assert.equal(autoRunInSmart('NOD_browser'), false);
  assert.equal(autoRunInSmart('NOD_vault_allow'), false);
  assert.equal(autoRunInSmart('NOD_schedule_create'), false);
  assert.equal(autoRunInSmart('NOD_limits_update'), false);
  assert.equal(autoRunInSmart('GMAIL_SEND'), false);
  assert.equal(autoRunInSmart('unknown_action'), false);
});

test('permissionMode reads the stored setting and fails safe to manual', async () => {
  const fake = (mode: string | null): Pick<Pool, 'query'> =>
    ({
      async query(sql: string) {
        assert.match(sql, /permission_mode FROM account_settings/);
        return { rows: mode === null ? [] : [{ permission_mode: mode }] };
      },
    }) as Pick<Pool, 'query'>;
  assert.equal(await permissionMode(fake('off')), 'off');
  assert.equal(await permissionMode(fake('smart')), 'smart');
  assert.equal(await permissionMode(fake('manual')), 'manual');
  assert.equal(await permissionMode(fake(null)), 'manual');
  assert.equal(await permissionMode(fake('garbage')), 'manual');
});
