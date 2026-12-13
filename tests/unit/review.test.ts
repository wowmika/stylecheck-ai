import {it,expect,vi,afterEach} from 'vitest';
import {NextRequest} from 'next/server';
import sharp from 'sharp';
import {sample} from '../../src/lib/ai/demo';
import {handle} from '../../src/lib/ai/api';
import {saveLook} from '../../src/lib/supabase/save';
import {validated,analysisResponse,wardrobeResponse} from '../../src/lib/ai/schemas';

const db=vi.hoisted(()=>vi.fn());
vi.mock('../../src/lib/supabase/client',()=>({client:db}));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.restoreAllMocks();});
const ctx={occasion:'Office',budget:500} as const;
const cv={pose:null,palette:Array(5).fill('#cccccc'),contrast:1,harmony:'Neutral'};
const result={...validated.parse(sample(ctx,cv,false)),overallScore:86};
const photo={cv,image:'data:image/jpeg;base64,private',points:[]};

it('private and mock reports never even open the persistence client',async()=>{
  for(const privacy of [true,false]) await saveLook('user',{...ctx,photo,result,privacy,mock:!privacy});
  expect(db).not.toHaveBeenCalled();
});
it.each(['Your face is 8/10','Skin tone score 4','Lose weight','Facial beauty','Attractiveness 90','Body type rating','data:image/jpeg;base64,AAAA'])('rejects unsafe prose %s',value=>{
  expect(analysisResponse.safeParse({analysisMode:'live',comparison:null,result:{...result,editorialSummary:value}}).success).toBe(false);
  expect(wardrobeResponse.safeParse({analysisMode:'live',indices:[0],advice:value}).success).toBe(false);
});

it.each(['analyze','compare','wardrobe'] as const)('redacts upstream failures for %s',async kind=>{
  vi.stubEnv('MOCK_AI_RESPONSES','false').stubEnv('DEV_BYPASS_LIMITS','true').stubEnv('VERCEL','');
  const bytes=await sharp({create:{width:12,height:12,channels:3,background:'red'}}).jpeg().toBuffer();
  const shot={cv,image:'data:image/jpeg;base64,'+bytes.toString('base64')};
  const body=kind==='wardrobe'?{...ctx,items:result.detectedWardrobeItems}:
    {...ctx,photo:shot,...(kind==='compare'?{before:shot,original:result}:{})};
  const call=()=>handle(new NextRequest('http://localhost/api/'+kind,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }),kind);
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  vi.stubEnv('OPENAI_API_KEY','');
  expect((await call()).status).toBe(503);
  vi.stubEnv('OPENAI_API_KEY','fake-unit-key');
  for(const [code,status,word] of [[429,503,'busy'],[408,504,'timed out'],[200,502,'incomplete']] as const){
    vi.stubGlobal('fetch',async()=>Response.json(code===200?
      {choices:[{finish_reason:'stop',message:{content:'invalid JSON'}}]}:{error:{message:shot.image}},
      {status:code,headers:{'retry-after-ms':'1'}}));
    const response=await call();
    expect(response.status).toBe(status);
    const json=await response.json();
    expect(json.analysisMode).toBe('live');
    expect(json.error).toContain(word);
    expect(JSON.stringify(json)).not.toContain(shot.image);
  }
  expect(log).toHaveBeenCalledWith(expect.stringContaining('PROVIDER_LIMIT upstream=429'));
  vi.stubGlobal('fetch',async()=>Response.json({choices:[{finish_reason:'length',message:{content:shot.image}}]}));
  expect(await (await call()).json()).toMatchObject({code:'TRUNCATED'});
  vi.stubGlobal('fetch',async()=>Response.json({choices:[{finish_reason:'stop',message:{content:'{}'}}]}));
  const field=kind==='wardrobe'?'indices':'usable';
  expect(await (await call()).json()).toMatchObject({code:'INVALID_REPORT',validation:{field,rule:'invalid_type'}});
  expect(log).toHaveBeenCalledWith(expect.stringContaining('field='+field+' rule=invalid_type'));
  vi.stubGlobal('fetch',async()=>Response.json({error:{message:shot.image,
    details:[{reason:'API_KEY_INVALID'}]}},{status:400}));
  expect(await (await call()).json()).toMatchObject({code:'PROVIDER_AUTH'});
  expect(JSON.stringify(log.mock.calls)).not.toContain(shot.image);
  expect(JSON.stringify(log.mock.calls)).not.toContain('fake-unit-key');
});

it('allows neutral pose directions but blocks personal evaluations in category reasoning',()=>{
  function accepts(reasoning:string){
    const categories=result.categories.map((entry,i)=>i===2?{...entry,reasoning}:entry);
    return analysisResponse.safeParse({analysisMode:'live',comparison:null,result:{...result,categories}}).success;
  }
  expect(accepts('Face the camera to show the jacket seams.')).toBe(true);
  expect(accepts('Shift your weight onto one foot to let the jacket hang straight.')).toBe(true);
  expect(accepts('The contrasting belt adds visual weight to the outfit.')).toBe(true);
  expect(accepts('Face the camera. Your face is 7/10.')).toBe(false);
  expect(accepts('Lose weight to improve this outfit.')).toBe(false);
  expect(accepts('Your skin tone is too dark.')).toBe(false);
  expect(accepts('Your body type scores 8/10.')).toBe(false);
});
