import { NextResponse } from 'next/server';
import { GEMINI_MODEL, isGeminiConfigured } from '@/lib/gemini-server';

export async function GET() {
  return NextResponse.json({
    connected: isGeminiConfigured(),
    model: GEMINI_MODEL,
  });
}
