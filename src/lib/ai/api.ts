import {z} from 'zod';
import {analysisMode,guestQuota,providerKeyMismatch} from './mode';
import { type NextRequest, NextResponse } from 'next/server';
import {createHmac} from 'node:crypto';
import sharp from 'sharp';
import {server} from '../supabase/server';
import {analysisRequest,compareRequest,wardrobeRequest,analysisResponse,wardrobeResponse,failure,diagnostics,validationDetail} from './schemas';
import {analyze,suggest} from './vision';

const attempts=new Map<string,number>();
async function allowed(req:NextRequest,kind:string){
  if(guestQuota()==='bypass') return true;
  const db=analysisMode()==='mock'?null:await server();
  const user=db?(await db.auth.getUser()).data.user:null;
  if(db && user){
    const {data,error}=await db.rpc('take_check',{wardrobe:kind==='wardrobe'});
    if(error) throw error;
    return z.boolean().parse(data);
  }
  const ip=process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')?.split(',')[0]:'local';
  const day=new Date().toISOString().slice(0,10);
  const group=kind==='wardrobe'?'wardrobe':'photo';
  const hash=createHmac('sha256',process.env.QUOTA_SECRET||'local-demo').update(day+group+ip).digest('hex');
  const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(db && process.env.QUOTA_SECRET && serviceKey){
    const reply=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/rpc/take_guest_check',{
      method:'POST',cache:'no-store',
      headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json'},
      body:JSON.stringify({token:hash,wardrobe:group==='wardrobe'})
    });
    if(!reply.ok) throw Error('Quota unavailable');
    return z.boolean().parse(await reply.json());
  }

  const key=day+hash;
  if(attempts.size>10000) for(const id of attempts.keys()) if(!id.startsWith(day)) attempts.delete(id);
  const used=attempts.get(key)||0;
  if(used>=(group==='wardrobe'?12:3)) return false;
  attempts.set(key,used+1);
  return true;
}
function error(message:string,status:number,code?:keyof typeof diagnostics,validation?:z.infer<typeof validationDetail>){
  return NextResponse.json(failure.parse({error:message,code,validation,analysisMode:analysisMode()}),
    {status,headers:{'Cache-Control':'no-store'}});
}
function diagnostic(code:keyof typeof diagnostics,status:number,err?:unknown){
  // Do not serialize exceptions, upstream messages, request bodies, or Zod input.
  const upstream=err instanceof Error && 'status' in err && typeof err.status==='number'
    ? err.status : undefined;
  const issue=err instanceof z.ZodError?err.issues[0]:undefined;
  const rule=issue?.message==='Only styling feedback is permitted'?'styling_policy':
    issue?.message==='Over budget'?'over_budget':
    issue?.message==='Repeated category'?'duplicate_category':issue?.code;
  const detail=validationDetail.safeParse({field:issue?.path.join('.')||'root',rule});
  const validation=detail.success?detail.data:undefined;
  // Next's dev log can collapse object arguments to {}. Emit one sanitized line.
  console.error('[StyleCheck] '+code+(upstream?' upstream='+upstream:'')+
    (validation?' field='+validation.field+' rule='+validation.rule:''));
  return error(diagnostics[code],status,code,validation);
}

async function validImage(image:string){
  try {
    const file=sharp(Buffer.from(image.split(',')[1],'base64'),{limitInputPixels:4000000});
    const meta=await file.metadata();
    if(meta.format!=='jpeg' || meta.width>1600 || meta.height>1600 || meta.exif) return false;
    await file.resize(8).toBuffer();
    return true;
  } catch {return false;}
}
export async function handle(req:NextRequest,kind:'analyze'|'compare'|'wardrobe'){
  if(!req.headers.get('content-type')?.startsWith('application/json')) return error('JSON required.',415);
  if(Number(req.headers.get('content-length'))>3800000) return error('Please use a smaller image.',413);
  const reader=req.body?.getReader();
  if(!reader) return error('JSON required.',400);
  let raw:unknown;
  try{
    let size=0;
    let body='';
    const decoder=new TextDecoder();
    while(true){
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>3800000){
        void reader.cancel().catch(()=>{});
        return error('Please use a smaller image.',413);
      }
      body+=decoder.decode(value,{stream:true});
    }
    raw=JSON.parse(body+decoder.decode());
  }catch{return error('Invalid JSON request.',400);}
  const parsed=kind==='wardrobe'?wardrobeRequest.safeParse(raw):
    kind==='compare'?compareRequest.safeParse(raw):analysisRequest.safeParse(raw);
  if(!parsed.success) return error('Check the photo and required fields.',400);
  const input=parsed.data as z.infer<typeof analysisRequest> | z.infer<typeof compareRequest> | z.infer<typeof wardrobeRequest>;
  if('photo' in input && (!await validImage(input.photo.image) ||
    ('before' in input && !await validImage((input as z.infer<typeof compareRequest>).before.image)))) return error('Choose a readable JPEG image.',400);
  if(analysisMode()==='live' && providerKeyMismatch())return diagnostic('KEY_MISMATCH',503);
  if(analysisMode()==='live' && !process.env.OPENAI_API_KEY)
    return diagnostic('KEY_MISSING',503);
  try {
    if(!await allowed(req,kind)) return diagnostic('DAILY_LIMIT',429);
  }catch{
    return diagnostic('QUOTA_SERVICE',503);
  }
  try {
    const response='items' in input
      ? wardrobeResponse.parse(await suggest(input))
      : analysisResponse.parse(await analyze(input));
    return NextResponse.json(response,{headers:{'Cache-Control':'private, no-store','X-StyleCheck-Mode':response.analysisMode}});
  } catch(err) {
    if(err instanceof z.ZodError)return diagnostic('INVALID_REPORT',502,err);
    if(err instanceof SyntaxError)return diagnostic('INVALID_JSON',502);
    if(err instanceof Error){
      const status='status' in err?err.status:undefined;
      if(err.message==='unusable')return diagnostic('UNUSABLE',422);
      if(err.message==='truncated')return diagnostic('TRUNCATED',502);
      if(err.message==='incomplete')return diagnostic('INCOMPLETE',502);
      if(err.message==='context' || err.message==='item')return diagnostic('INVALID_CONTEXT',502);
      if(err.name==='APIConnectionTimeoutError' || err.constructor.name==='APIConnectionTimeoutError' ||
         status===408 || status===504)return diagnostic('PROVIDER_TIMEOUT',504,err);
      if(status===429)return diagnostic('PROVIDER_LIMIT',503,err);
      if(status===400 && 'error' in err){
        const credentials=z.object({details:z.array(z.object({reason:z.string().optional()}))}).safeParse(err.error);
        if(credentials.success && credentials.data.details.some(detail=>detail.reason==='API_KEY_INVALID'))
          return diagnostic('PROVIDER_AUTH',503,err);
      }
      if(status===401 || status===403)return diagnostic('PROVIDER_AUTH',503,err);
      if(typeof status==='number')return diagnostic(status>=500?'PROVIDER_UNAVAILABLE':'PROVIDER_REQUEST',503,err);
      if(err.constructor.name==='APIConnectionError')return diagnostic('PROVIDER_NETWORK',503);
    }
    return diagnostic('ANALYSIS_FAILED',503);
  }
}
