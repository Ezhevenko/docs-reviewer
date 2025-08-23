import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const PROMPT_PATH = path.join(process.cwd(), 'prompt.json');

async function loadPrompt() {
  const data = await fs.readFile(PROMPT_PATH, 'utf-8').catch(() => '{"prompt": ""}');
  return JSON.parse(data).prompt || '';
}

export async function POST(req: NextRequest) {
  try {
    const { articleText } = await req.json();
    const prompt = await loadPrompt();

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OpenAI API key not configured' }, { status: 500 });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: articleText },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json({ error: errText }, { status: response.status });
    }

    const data = await response.json();
    const recommendations = data.choices?.[0]?.message?.content ?? '';

    return NextResponse.json({ recommendations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Unknown error' }, { status: 500 });
  }
}
