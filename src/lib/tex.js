// معادلات LaTeX بين $...$ — بتترسم وقت البناء (SSR) فمفيش JS بيوصل للطالب.
// أي نص مفيهوش $ بيمشي على mathHtml زي ما هو، فمفيش أي تغيير في المحتوى الحالي.
import katex from 'katex';
import { mathHtml, mdHtml } from './math.js';

const TEX = /\$([^$]{1,600})\$/;

export const hasTex = (s) => TEX.test(String(s == null ? '' : s));

export const texHtml = (input) => {
  const s = String(input == null ? '' : input);
  if (!s.includes('$')) return mdHtml(s);
  const parts = s.split(/\$([^$]{1,600})\$/g);
  return parts
    .map((part, i) => {
      if (i % 2 === 0) return mdHtml(part);
      try {
        return '<span class="tex" dir="ltr">' + katex.renderToString(part, { throwOnError: false, strict: 'ignore', output: 'html' }) + '</span>';
      } catch (e) {
        return mdHtml('$' + part + '$');
      }
    })
    .join('');
};
