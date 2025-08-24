import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';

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
    const secret = process.env.CONFLUENCE_WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 }
      );
    }

    const providedSecret = req.headers.get('x-webhook-secret');
    if (providedSecret !== secret) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { pageId } = await req.json();
    if (!pageId) {
      return NextResponse.json(
        { error: 'Missing pageId' },
        { status: 400 }
      );
    }

    const articleText = await fetchConfluenceContent(pageId);

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      );
    }

    const promptPath = path.join(process.cwd(), 'prompt.json');
    const systemPrompt = JSON.parse(
      await fs.promises.readFile(promptPath, 'utf8')
    );

    const openai = new OpenAI({ apiKey });
    const response = await openai.responses.create({
      model: 'gpt-4.1-mini',
      input: [
        systemPrompt,
        {
          role: 'user',
          content: [
            { type: 'input_text', text: articleText },
          ],
        },
      ],
      text: { format: { type: 'text' } },
      reasoning: {},
      tools: [],
      temperature: 1,
      max_output_tokens: 8272,
      top_p: 1,
      store: true,
    });

    const recommendations = response.output_text || '';

    return NextResponse.json({ recommendations });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Unknown error' },
      { status: 500 }
    );
  }
}
