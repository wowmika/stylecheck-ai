import { NextResponse } from 'next/server';
import { z } from 'zod';
import { analysisMode, guestQuota } from '@/lib/ai/mode';

export const dynamic = 'force-dynamic';
const health = z.object({
  build: z.literal('running'),
  analysisMode: z.enum(['live','mock']),
  providerHost: z.string().nullable(),
  aiConfigured: z.boolean(),
  supabase: z.enum(['guest','incomplete','ready','unavailable']),
  guestQuota: z.enum(['database','instance','bypass']),
  ready: z.boolean()
}).strict();

async function checkDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url && !key) return 'guest';
  if (!url || !key) return 'incomplete';
  try {
    const response = await fetch(url + '/rest/v1/rpc/stylecheck_ready', {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(3000),
      cache: 'no-store'
    });
    return response.ok && await response.json() === true ? 'ready' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export async function GET() {
  const mode = analysisMode();
  const supabase = await checkDatabase();
  const endpoint = URL.parse(process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1');
  const providerHost = endpoint && ['https:', 'http:'].includes(endpoint.protocol)
    ? endpoint.hostname || null : null;
  const aiConfigured = mode === 'mock' || Boolean(providerHost && process.env.OPENAI_API_KEY);
  const ready = aiConfigured && (supabase === 'guest' || supabase === 'ready');
  const body = health.parse({
    build: 'running', analysisMode: mode, providerHost, aiConfigured, supabase, guestQuota: guestQuota(), ready
  });
  return NextResponse.json(body, {
    status: ready ? 200 : 503,
    headers: { 'Cache-Control': 'no-store' }
  });
}
