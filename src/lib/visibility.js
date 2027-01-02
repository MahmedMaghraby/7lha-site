// الإظهار/الإخفاء والجدولة — مكان واحد بيتقرا منه البناء والمتصفح.
//
// كل عنصر ليه مفتاح نصي ثابت:
//   box:<id>                  صندوق في صفحة «حلّها»
//   tab:<key>                 تاب جوه صفحة المادة
//   chapter:<subject>:<ch>    باب
//   unit:<subject>:<ch>:<n>   درس/وحدة جوه باب
//   lesson:<subject>:<ch>:<k> درس جوه باب
//
// الشكل: { "<key>": { "hidden": true, "releaseAt": "2027-01-05T00:00:00Z" } }
//
// حالات:
//   مفيش مفتاح            → ظاهر عادي.
//   hidden: false         → ظاهر عادي.
//   hidden: true + تاريخ  → بيتعمله render مخفي، والمتصفح بيظهره لما التاريخ
//                            يجي (من غير ما نستنى بناء جديد)، وبيلزق عليه
//                            «نزل جديد» لمدة أسبوع.
//   hidden: true بلا تاريخ → مش بيتعمله render خالص. الصفوف في الداتا زي ما هي.
import VIS from '../data/visibility.json';

const ITEMS = (VIS && VIS.items) || {};

export const visibilityOf = (key) => ITEMS[key] || null;

// مفتاح متخفي نهائي (مفيش تاريخ نزول) = مايتعملهوش render.
export const vSkip = (key) => {
  const v = ITEMS[key];
  return !!(v && v.hidden && !v.releaseAt);
};

// خصائص بتتحط على كل عنصر مربوط: المفتاح دايمًا (عشان التعديل الحيّ من
// لوحة الأدمن يلاقيه)، والمخفي كمان، والتاريخ لو فيه جدولة.
export const vProps = (key) => {
  const v = ITEMS[key];
  const out = { 'data-vkey': key };
  if (!v || !v.hidden) return out;
  out.hidden = true;
  if (v.releaseAt) out['data-rel'] = String(v.releaseAt);
  return out;
};

// كل المفاتيح المتخفية (للاستخدام في الأدمن والفحص).
export const hiddenKeys = () => Object.keys(ITEMS).filter((k) => ITEMS[k] && ITEMS[k].hidden);
