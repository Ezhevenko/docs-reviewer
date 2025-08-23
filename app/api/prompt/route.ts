import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const PROMPT_PATH = path.join(process.cwd(), 'prompt.json');

export async function GET() {
  const data = await fs.readFile(PROMPT_PATH, 'utf-8').catch(() => '{"prompt": ""}');
  return NextResponse.json(JSON.parse(data));
}

export async function PUT(req: NextRequest) {
  const { prompt } = await req.json();
  await fs.writeFile(PROMPT_PATH, JSON.stringify({ prompt }), 'utf-8');
  return NextResponse.json({ status: 'ok' });
}
