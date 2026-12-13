import {afterEach,expect,it,vi} from 'vitest';
import {paletteClusters} from '../../src/lib/cv/colorAnalysis';
import {summarize} from '../../src/lib/cv/poseDetection';
import {analysisMode,guestQuota} from '../../src/lib/ai/mode';
import {analysisResponse,compareRequest,wardrobeResponse} from '../../src/lib/ai/schemas';
import {analyze,suggest} from '../../src/lib/ai/vision';

afterEach(()=>{
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const input={
  occasion:'Office' as const,budget:500 as const,privacy:true,
  photo:{image:'data:image/jpeg;base64,/9j/',cv:{
    contrast:2,harmony:'Neutral contrast',pose:null,
    palette:['#000000','#333333','#555555','#777777','#ffffff']
  }}
};

it('labels mock responses for all three APIs and recomputes deltas',async()=>{
  vi.stubEnv('MOCK_AI_RESPONSES','true');
  const before=analysisResponse.parse(await analyze(input));
  expect(before.analysisMode).toBe('mock');
  const comparison=compareRequest.parse({...input,before:input.photo,original:{...before.result,overallScore:0}});
  const after=analysisResponse.parse(await analyze(comparison));
  expect(after.analysisMode).toBe('mock');
  expect(after.comparison?.delta).toBe(6);
  const outfit=wardrobeResponse.parse(await suggest({occasion:'Office',items:before.result.detectedWardrobeItems}));
  expect(outfit.analysisMode).toBe('mock');
  expect(outfit.indices).toEqual([0,1,2]);
});

it('does not substitute example scores when credentials are missing',async()=>{
  vi.stubEnv('MOCK_AI_RESPONSES',undefined).stubEnv('OPENAI_API_KEY',undefined);
  expect(analysisMode()).toBe('live');
  await expect(analyze(input)).rejects.toThrow('configuration');
});

it('disallows a quota bypass on Vercel',()=>{
  vi.stubEnv('VERCEL','1').stubEnv('DEV_BYPASS_LIMITS','true').stubEnv('QUOTA_SECRET',undefined);
  expect(guestQuota()).toBe('instance');
});

it('uses Canvas when OpenCV fails, and reports which algorithm ran',async()=>{
  const pixels=Array.from({length:5},(_,i)=>[i*40,20,40]);
  const fallback=await paletteClusters(pixels,false,async()=>{throw Error('WASM unavailable');});
  expect(fallback.colourSource).toBe('Canvas');
  expect(fallback.colors).toHaveLength(5);
  expect(fallback.colors.flat().every(Number.isFinite)).toBe(true);
  const accelerated=await paletteClusters(pixels,false,async()=>pixels);
  expect(accelerated.colourSource).toBe('OpenCV');
});

it('measures shoulder and torso angles with image aspect ratio',()=>{
  const points=Array.from({length:33},()=>({x:0,y:0,z:0,visibility:0}));
  points[11]={x:.25,y:.25,z:0,visibility:1};
  points[12]={x:.75,y:.5,z:0,visibility:1};
  points[23]={x:.25,y:.75,z:0,visibility:1};
  points[24]={x:.75,y:.75,z:0,visibility:1};
  expect(summarize(points,400,800)).toMatchObject({shoulderAlignmentDeg:45,torsoLeanDeg:0});
});


it('routes live photo context through the OpenAI SDK with a controlled HTTP response',async()=>{
  vi.stubEnv('MOCK_AI_RESPONSES','true');
  const {overallScore,...analysis}=(await analyze(input)).result;
  vi.stubEnv('MOCK_AI_RESPONSES','false').stubEnv('OPENAI_API_KEY','unit-test-only');
  vi.stubEnv('OPENAI_BASE_URL','');
  let attempts=0;
  const request=vi.fn(async (_url:unknown,options:RequestInit)=>{
    attempts++;
    if(attempts===1) return new Response('{}',{status:503,headers:{'retry-after-ms':'1'}});
    const body=JSON.parse(String(options.body));
    if(attempts===2){
      expect(String(_url)).toBe('https://api.openai.com/v1/chat/completions');
      expect(body.store).toBe(false);
      expect(body.response_format.json_schema.strict).toBe(true);
    }else{
      expect(String(_url)).toBe('https://vision.invalid/v1beta/openai/chat/completions');
      expect(body.model).toBe('test-flash');
      expect(body.store).toBeUndefined();
      expect(body.response_format).toEqual({type:'json_object'});
      expect(body.messages[0].content).toContain('verdictTitle');
      expect(body.messages[1].content[1].image_url.detail).toBeUndefined();
    }
    const [context,image]=body.messages[1].content;
    expect(JSON.parse(context.text)).toMatchObject({
      occasion:input.occasion,budget:input.budget,metrics:input.photo.cv
    });
    expect(image.image_url.url).toEqual(input.photo.image);
    return Response.json({choices:[{finish_reason:'stop',message:{
      role:'assistant',content:JSON.stringify({usable:true,analysis,notes:{changes:'No retake',remainingTip:'Keep the same frame'}})
    }}]});
  });
  vi.stubGlobal('fetch',request);
  const output=await analyze(input);
  expect(request).toHaveBeenCalledTimes(2);
  expect(output.analysisMode).toBe('live');
  expect(output.result.overallScore).toBe(overallScore);
  vi.stubEnv('OPENAI_BASE_URL','https://vision.invalid/v1beta/openai/').stubEnv('OPENAI_MODEL','test-flash');
  expect(await analyze(input)).toEqual(output);
});

it('rejects malformed output instead of returning a fabricated score',async()=>{
  vi.stubEnv('MOCK_AI_RESPONSES','false').stubEnv('OPENAI_API_KEY','unit-test-only');
  vi.stubEnv('OPENAI_BASE_URL','https://vision.invalid/v1');
  vi.stubGlobal('fetch',async()=>Response.json({
    choices:[{finish_reason:'stop',message:{content:'{}'}}]
  }));
  await expect(analyze(input)).rejects.toThrow();
});

it('runs the packaged OpenCV WASM on synthetic RGB samples',async()=>{
  const pixels=[0,50,100,150,200].map(v=>[v,v,v]);
  const result=await paletteClusters([...pixels,...pixels],false);
  expect(result.colourSource).toBe('OpenCV');
  expect(result.colors.map(rgb=>rgb[0]).sort((a,b)=>a-b)).toEqual([0,50,100,150,200]);
});

it('parses a fenced Gemini report with braces inside a string and enforces its schema',async()=>{
  vi.stubEnv('MOCK_AI_RESPONSES','true');
  const {overallScore,...analysis}=(await analyze(input)).result;
  vi.stubEnv('MOCK_AI_RESPONSES','false').stubEnv('OPENAI_API_KEY','test-only')
    .stubEnv('OPENAI_BASE_URL','https://generativelanguage.googleapis.com/v1beta/openai/')
    .stubEnv('OPENAI_MODEL','gemini-3.8-flash');
  const report={usable:true,analysis,notes:{changes:'A } detail {',remainingTip:'Keep the frame'}};
  let content='Report\n```json\n'+JSON.stringify(report)+'\n```';
  const transport=vi.fn(async (_url:unknown,options:RequestInit)=> {
    const body=JSON.parse(String(options.body));
    return Response.json({choices:[{finish_reason:'stop',message:{content}}],model:body.model});
  });
  vi.stubGlobal('fetch',transport);
  expect((await analyze(input)).result.overallScore).toBe(overallScore);
  const body=JSON.parse(String(transport.mock.calls[0][1].body));
  expect(body.max_tokens).toBeGreaterThanOrEqual(4096);
  expect(body.messages[0].content).toContain('outfitCoordination');
  expect(body.messages[0].content).toContain('remainingTip');
  expect(body.messages[1].content[1].image_url).toEqual({url:input.photo.image});
  expect(body.store).toBeUndefined();
  content='```json\n{}\n```';
  await expect(analyze(input)).rejects.toMatchObject({name:'ZodError'});
  content=JSON.stringify(report)+JSON.stringify(report);
  await expect(analyze(input)).rejects.toThrow();
});

it('blocks an inherited OpenAI key before sending a Gemini request',async()=>{
  vi.stubEnv('MOCK_AI_RESPONSES','false').stubEnv('OPENAI_API_KEY','sk-test-only')
    .stubEnv('OPENAI_BASE_URL','https://generativelanguage.googleapis.com/v1beta/openai/');
  const send=vi.fn(async()=>Response.json({}, {status:400}));
  vi.stubGlobal('fetch',send);
  await expect(analyze(input)).rejects.toThrow('provider-key-mismatch');
  expect(send).not.toHaveBeenCalled();
});
