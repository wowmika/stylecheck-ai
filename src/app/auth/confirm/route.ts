import { server } from '@/lib/supabase/server';
import {NextResponse} from 'next/server';
export async function GET(request:Request){
  const url=new URL(request.url);
  const code=url.searchParams.get('code');
  const db=await server();
  if(code && db){
    const {error}=await db.auth.exchangeCodeForSession(code);
    if(!error) return NextResponse.redirect(new URL('/analyze',url));
  }
  return new Response('Sign-in link expired. Return to StyleCheck and request a new link.',{status:400});
}
