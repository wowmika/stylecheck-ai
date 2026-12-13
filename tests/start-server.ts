import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';

// Keep a direct handle to Next so Windows does not leave an npm subprocess running.
export default async function startServer(){
  const server = spawn(process.execPath, [
    'node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3271'
  ], {
    stdio:'inherit',
    env:{...process.env, MOCK_AI_RESPONSES:'true', DEV_BYPASS_LIMITS:'true',
      NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_ANON_KEY:'',OPENAI_API_KEY:'',
      OPENAI_BASE_URL:'https://user:password@vision.invalid/private?token=hidden',
      SUPABASE_SERVICE_ROLE_KEY:'',NEXT_TELEMETRY_DISABLED:'1'}
  });
  const stop = async () => {
    if(server.exitCode !== null || server.signalCode !== null) return;
    const exit = once(server,'exit');
    server.kill();
    await exit;
  };
  try {
    for(let i=0;i<90;i++){
      if(server.exitCode !== null) throw Error('Next server exited during startup.');
      const response = await fetch('http://127.0.0.1:3271/api/health',{
        signal:AbortSignal.timeout(1500)
      }).catch(()=>null);
      if(response?.ok && (await response.json()).analysisMode==='mock') return stop;
      await delay(300);
    }
    throw Error('Mock server readiness check timed out.');
  } catch(error) {
    await stop();
    throw error;
  }
}
