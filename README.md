# Docs Reviewer

This Next.js service accepts Confluence webhooks containing article text and returns editing recommendations from OpenAI.

## Usage

1. Write the system prompt to `prompt.json` in the project root:
   ```json
   { "prompt": "<your instruction for the model>" }
   ```
2. Send a `POST` request to `/api/confluence-webhook` with JSON payload:
   ```json
   { "articleText": "<text from Confluence>" }
   ```
   The response contains recommendations:
   ```json
   { "recommendations": "<model output>" }
   ```

## Development

- `npm run dev` – start the development server.
- `npm run build` – build the project.

The project stores no data in a database; the prompt lives only in `prompt.json`.
