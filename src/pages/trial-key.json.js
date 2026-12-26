import { trialPicks } from '../lib/trial.js';

export async function GET() {
  const key = {};
  for (const q of trialPicks()) key[q.id] = { a: q.answer, s: q.solution };
  return new Response(JSON.stringify(key), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  });
}
