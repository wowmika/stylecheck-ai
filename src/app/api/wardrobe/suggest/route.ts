import {handle} from '@/lib/ai/api';
import type {NextRequest} from 'next/server';
export const maxDuration=120;
export function POST(request:NextRequest){ return handle(request,'wardrobe'); }
