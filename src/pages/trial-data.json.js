import { trialAll } from '../lib/trial.js';

// مجموعات التجربة لكل مسار ولغة، بتتبني وقت البناء.
// الصفحة بتقرا منها اللي الزائر اختاره، عشان الخمسة يكونوا من أول باب في مساره.
export async function GET() {
  return new Response(JSON.stringify(trialAll()), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  });
}
