import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const PROMPT_PATH = path.join(process.cwd(), 'prompt.json');

async function loadPrompt() {
  const data = await fs
    .readFile(PROMPT_PATH, 'utf-8')
    .catch(() => '{"prompt": ""}');
  return JSON.parse(data).prompt || '';
}

async function fetchConfluenceContent(pageId: string) {
  const baseUrl = process.env.CONFLUENCE_BASE_URL;
  const user = process.env.CONFLUENCE_USER;
  const token = process.env.CONFLUENCE_API_TOKEN;

  if (!baseUrl || !user || !token) {
    throw new Error('Confluence credentials not configured');
  }

  const auth = Buffer.from(`${user}:${token}`).toString('base64');
  const headers = {
    Authorization: `Basic ${auth}`,
    Accept: 'application/json',
  };

  const metaRes = await fetch(
    `${baseUrl}/wiki/rest/api/content/${pageId}`,
    { headers }
  );

  if (!metaRes.ok) {
    const text = await metaRes.text();
    throw new Error(`Confluence meta fetch failed: ${text}`);
  }

  const meta = await metaRes.json();
  const selfLink: string | undefined = meta?._links?.self;
  if (!selfLink) {
    throw new Error('Confluence meta missing self link');
  }

  const contentUrl =
    (selfLink.startsWith('http') ? selfLink : `${baseUrl}${selfLink}`) +
    '?expand=body.export_view';
  const contentRes = await fetch(contentUrl, { headers });

  if (!contentRes.ok) {
    const text = await contentRes.text();
    throw new Error(`Confluence content fetch failed: ${text}`);
  }

  const json = await contentRes.json();
  return (
    json.body?.export_view?.value || json.body?.storage?.value || ''
  );
}

export async function POST(req: NextRequest) {
  try {
    const { pageId } = await req.json();
    if (!pageId) {
      return NextResponse.json(
        { error: 'Missing pageId' },
        { status: 400 }
      );
    }

    const prompt = await loadPrompt();
    const articleText = await fetchConfluenceContent(pageId);

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      );
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: articleText },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: errText },
        { status: response.status }
      );
    }

    const data = await response.json();
    const recommendations = data.choices?.[0]?.message?.content ?? '';

    return NextResponse.json({ recommendations });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Unknown error' },
      { status: 500 }
    );
  }
}
