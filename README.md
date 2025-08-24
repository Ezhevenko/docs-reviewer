# Docs Reviewer

This Next.js service accepts Confluence webhooks containing a Confluence `pageId`, fetches the page content and returns editing recommendations from OpenAI.

## Usage

1. Set the following environment variables so the service can access Confluence:
   - `CONFLUENCE_BASE_URL` – base URL of your Confluence instance (e.g. `https://your-domain.atlassian.net`)
   - `CONFLUENCE_USER` – your Confluence username/email
   - `CONFLUENCE_API_TOKEN` – API token for the user

2. Send a `POST` request to `/api/confluence-webhook` with JSON payload:
   ```json
   { "pageId": "<confluence page id>" }
   ```
   The response contains recommendations:
   ```json
   { "recommendations": "<model output>" }
   ```

## Development

- `npm run dev` – start the development server.
- `npm run build` – build the project.

The project stores no data in a database; the system prompt is managed via OpenAI's prompt library (`pmpt_68ab1481167c8196a8681613de8ee9b20385cf7815a5556c`).
