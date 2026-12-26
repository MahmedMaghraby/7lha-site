import { subjectQuestionIds } from '../lib/dash.js';

export async function GET() {
  return new Response(JSON.stringify(subjectQuestionIds()), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  });
}
