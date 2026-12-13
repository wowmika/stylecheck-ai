import { defineConfig } from 'playwright/test';
export default defineConfig({
  testDir:'./tests/e2e',
  timeout:90000,
  workers:1,
  reporter:'list',
  globalSetup: './tests/start-server.ts',
  use:{baseURL:'http://127.0.0.1:3271',channel:process.env.PW_CHANNEL || undefined},
  projects:[
    {name:'desktop',use:{viewport:{width:1440,height:940}}},
    {name:'phone',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}
  ]
});
