import { refresh } from './lib/supabase/middleware';
export const proxy=refresh;
export const config={matcher:['/analyze','/wardrobe','/compare']};
