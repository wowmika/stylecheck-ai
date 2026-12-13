import {afterEach,expect,it,vi} from 'vitest';
import {verify} from '../../scripts/verify-live.mjs';
import {sample} from '../../src/lib/ai/demo';

const env={NEXT_PUBLIC_SUPABASE_URL:'https://database.invalid',
  NEXT_PUBLIC_SUPABASE_ANON_KEY:'sb_publishable_sensitive'};
const health={build:'running',providerHost:'vision.invalid',analysisMode:'live',supabase:'ready',aiConfigured:true,ready:true};
afterEach(()=>vi.unstubAllGlobals());

it('never submits the sample to a demo target',async()=>{
  const http=vi.fn(async()=>globalThis.Response.json({...health,analysisMode:'mock',supabase:'guest'}));
  vi.stubGlobal('fetch',http);
  const report=await verify([],env);
  expect(report.ok).toBe(false);
  expect(http).toHaveBeenCalledTimes(1);
  expect(report.markdown).toContain('AI mock');
});

it.each(['valid','empty','invalid','mock','error','limited','report','unsafe'])('checks live evidence with controlled transport %s',async scenario=>{
  const http=vi.fn(async(url,options)=>{
    if(url.endsWith('/health'))return globalThis.Response.json(health);
    if(url.endsWith('/stylecheck_ready'))return globalThis.Response.json(true);
    if(url.includes('style_analyses'))return scenario==='empty'?globalThis.Response.json([]):
      globalThis.Response.json({code:'42501'},{status:403});
    if(scenario==='report'||scenario==='unsafe')return globalThis.Response.json({
      code:'INVALID_REPORT',error:'sensitive',analysisMode:'live',
      validation:{field:scenario==='report'?'analysis.categories.0.key':'sensitive',rule:'invalid_value'}
    },{status:502});
    if(scenario==='limited')return globalThis.Response.json({
      code:'PROVIDER_LIMIT',error:'sensitive',analysisMode:'live'
    },{status:503});
    if(scenario==='error')throw Error('sensitive');
    const body=JSON.parse(options.body);
    const result={...sample(body,body.photo.cv,false),overallScore:86};
    return globalThis.Response.json({analysisMode:scenario==='mock'?'mock':'live',comparison:null,
      result:scenario==='invalid'?{}:result});
  });
  vi.stubGlobal('fetch',http);
  const report=await verify(['--url=https://app.invalid'],env);
  expect(report.markdown).toContain('vision.invalid');
  if(scenario==='report')expect(report.markdown).toContain('field=analysis.categories.0.key rule=invalid_value');
  if(scenario==='limited')expect(report.markdown).toContain('FAIL HTTP 503 PROVIDER_LIMIT');
  expect(report.ok).toBe(scenario==='valid');
  expect(report.markdown).not.toMatch(/sensitive|base64|app[.]invalid/);
  if(scenario==='empty')expect(http).toHaveBeenCalledTimes(3);
  else{
    const [,options]=http.mock.calls.at(-1);
    expect(options.headers.apikey).toBeUndefined();
    expect(JSON.parse(options.body).privacy).toBe(true);
  }
});
