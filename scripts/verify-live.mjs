import {fileURLToPath,pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {z} from 'zod';
import {analysisResponse,analysisRequest,diagnosticCode,diagnostics,validationDetail} from '../src/lib/ai/schemas.ts';

function origin(value){
  const url=new URL(value);
  const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(url.username || url.password || url.pathname!=='/' || url.search || url.hash ||
    !(url.protocol==='https:' || (local && url.protocol==='http:'))) throw Error();
  return url.origin;
}

const health=z.object({
  build:z.literal('running'),analysisMode:z.enum(['live','mock']),
  supabase:z.enum(['ready','guest','unavailable','incomplete']),
  providerHost:z.string().max(253).regex(/^[a-z0-9._-]+$|^\[[a-f0-9:]+\]$/i).nullable(),
  code:z.literal('KEY_MISMATCH').optional(),
  aiConfigured:z.boolean(),ready:z.boolean()
});
async function request(url,options={},timeout=10000){
  const response=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(timeout)});
  return {status:response.status,data:await response.json().catch(()=>null)};
}
async function checkAccess(env){
  const base=origin(env.NEXT_PUBLIC_SUPABASE_URL);
  const apikey=env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!apikey || apikey.startsWith('sb_secret_') || apikey===env.SUPABASE_SERVICE_ROLE_KEY)return false;
  if(!apikey.startsWith('sb_publishable_')){
    const claims=JSON.parse(Buffer.from(apikey.split('.')[1],'base64url').toString());
    if(claims.role!=='anon')return false;
  }
  const headers={apikey,'Content-Type':'application/json'};
  const rpc=await request(base+'/rest/v1/rpc/stylecheck_ready',{method:'POST',headers,body:'{}'});
  if(rpc.status!==200 || rpc.data!==true)return false;
  // Query only the ID column with zero rows. The revoked grant must deny the
  // statement even on an empty database. A successful empty array cannot pass.
  const read=await request(base+'/rest/v1/style_analyses?select=id&limit=0',{headers});
  return [401,403].includes(read.status) && read.data?.code==='42501';
}
async function checkPhoto(base){
  const image=await sharp(fileURLToPath(new URL('../public/editorial.webp',import.meta.url)))
    .resize({width:640,height:800,fit:'inside'}).jpeg({quality:80}).toBuffer();
  const swatches=await sharp(image).resize(5,1,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer();
  const palette=Array.from({length:5},(_,i)=>'#'+swatches.subarray(3*i,3*i+3).toString('hex'));
  const payload=analysisRequest.parse({
    occasion:'Office',budget:500,privacy:true,
    photo:{image:'data:image/jpeg;base64,'+image.toString('base64'),
      cv:{pose:null,palette,harmony:'Smoke test sample',contrast:1}}
  });
  const reply=await request(base+'/api/analyze',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
  },90000);
  if(reply.status!==200){
    const code=diagnosticCode.safeParse(reply.data?.code);
    const reason=code.success?' '+code.data+' - '+diagnostics[code.data]:'';
    const detail=validationDetail.safeParse(reply.data?.validation);
    const location=code.data==='INVALID_REPORT' && detail.success
      ? ' field='+detail.data.field+' rule='+detail.data.rule:'';
    return 'FAIL HTTP '+reply.status+reason+location;
  }
  const parsed=analysisResponse.safeParse(reply.data);
  if(!parsed.success || parsed.data.analysisMode!=='live' || parsed.data.comparison!==null ||
    parsed.data.result.occasionFit.occasion!==payload.occasion ||
    parsed.data.result.budgetMakeover.budgetInr!==payload.budget)return 'FAIL response contract';
  return 'PASS HTTP 200, live, Zod validated';
}

export async function verify(args,env){
  let status='FAIL health or URL invalid';
  let access='SKIP';
  let photo='SKIP';
  let ready=false;
  try{
    if(args.length>1 || (args.length && !args[0].startsWith('--url=')))throw Error();
    const base=origin(args.length?args[0].slice(6):'http://localhost:3000');
    const response=await request(base+'/api/health');
    const h=health.parse(response.data);
    ready=response.status===200 && h.ready && Boolean(h.providerHost) && h.aiConfigured && h.analysisMode==='live';
    status=(ready?'PASS':'FAIL')+' HTTP '+response.status+', AI '+h.analysisMode+', provider '+(h.providerHost??'invalid')+', Supabase '+h.supabase;
    if(h.code)status+=' '+h.code+' - '+diagnostics[h.code];
    if(h.supabase==='ready'){
      access='FAIL check public keys, migrations and permissions';
      if(await checkAccess(env))access='PASS readiness RPC and anonymous SELECT denied (42501)';
    }
    if(ready && (h.supabase==='guest' || access.startsWith('PASS'))){
      photo='FAIL timeout or invalid response';
      photo=await checkPhoto(base);
    }
  }catch{
    // Only controlled status strings may leave the verifier.
  }
  const ok=ready && photo.startsWith('PASS') && access.startsWith('PASS');
  const markdown=['## Live smoke check · '+new Date().toISOString(),'',
    '| Check | Result |','| --- | --- |','| Health | '+status+' |',
    '| Supabase | '+access+' |','| Private sample | '+photo+' |',
    '| Overall | '+(ok?'PASS':'INCOMPLETE')+' |'].join('\n');
  return {ok,markdown};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await verify(process.argv.slice(2),process.env);
  console.log(result.markdown);
  if(!result.ok)process.exitCode=1;
}
