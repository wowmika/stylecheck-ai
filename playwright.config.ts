import {defineConfig} from 'playwright/test';
export default defineConfig({
  testDir:'./tests/e2e',timeout:90000,workers:1,
  use:{baseURL:process.env.PW_BASE_URL||'http://127.0.0.1:3271',channel:process.env.PW_CHANNEL || undefined},
  projects:[{name:'desktop',use:{viewport:{width:1440,height:940}}},
    {name:'phone',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}],
  webServer:process.env.PW_EXTERNAL==='true'?undefined:{command:'npm run start -- -H 127.0.0.1 -p 3271',url:'http://127.0.0.1:3271',
    env:{MOCK_AI_RESPONSES:'true',DEV_BYPASS_LIMITS:'true'},timeout:90000}
});
