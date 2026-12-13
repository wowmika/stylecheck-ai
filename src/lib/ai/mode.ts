export function analysisMode(): 'live' | 'mock' {
  return process.env.MOCK_AI_RESPONSES === 'true' ? 'mock' : 'live';
}

export function guestQuota() {
  if (process.env.DEV_BYPASS_LIMITS === 'true' && !process.env.VERCEL) return 'bypass';
  return analysisMode()==='live' && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.QUOTA_SECRET ? 'database' : 'instance';
}

// An inherited shell credential can override the project's .env.local.
export function providerKeyMismatch(){
  return process.env.OPENAI_API_KEY?.startsWith('sk-')===true &&
    URL.parse(process.env.OPENAI_BASE_URL || '')?.hostname==='generativelanguage.googleapis.com';
}
