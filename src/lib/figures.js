// وجود الصورة ومقاسها من خريطة مولّدة وقت البناء (tools/gen-meta.mjs).
// قبل كده كان بيقرا الملفات من القرص، وده مستحيل في Worker وقت الطلب.
import { FIGURES } from '../data/figures.generated.js';

const nameOf = (img) => {
  const n = String(img || '').split('?')[0].split('/').pop();
  try { return decodeURIComponent(n); } catch (e) { return n; }
};

export const figureExists = (img) => {
  if (!img) return false;
  return Object.prototype.hasOwnProperty.call(FIGURES, nameOf(img));
};

export const figureDims = (img) => {
  if (!img) return null;
  const d = FIGURES[nameOf(img)];
  return Array.isArray(d) ? { w: d[0], h: d[1] } : null;
};
