import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const env = {
  ...process.env,
  MOCK_AI_RESPONSES: 'true',
  DEV_BYPASS_LIMITS: 'true',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_SUPABASE_URL: '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
  SUPABASE_SERVICE_ROLE_KEY: '',
  OPENAI_API_KEY: ''
};
// Let the browser runner manage colour without conflicting inherited settings.
delete env.NO_COLOR;
if (!env.PW_CHANNEL && process.platform === 'win32' &&
    existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')) {
  env.PW_CHANNEL = 'chrome';
}
for (const step of ['lint','typecheck','test:unit','build','test:e2e']) {
  const run = spawnSync(process.execPath, [process.env.npm_execpath, 'run', step], {
    env, stdio: 'inherit'
  });
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status ?? 1);
}
console.log('Verified lint, typecheck, unit, build and E2E in mock mode.');
