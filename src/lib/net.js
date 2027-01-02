// نداء شبكة بمهلة قصيرة. كل نداء خارجي في الموقع بيمرّ من هنا عشان مايفضلش
// معلّق: لو سوبابيز وقعت أو بطّأت، النداء بيفشل في ثانية ونص والميزة بتختفي
// بهدوء بدل ما الصفحة تستنى أو ترمي ٥٠٠.
export const NET_TIMEOUT_MS = 1500;

export function tfetch(input, init) {
  const opts = Object.assign({}, init || {});
  if (!opts.signal) {
    try { opts.signal = AbortSignal.timeout(NET_TIMEOUT_MS); } catch (e) { /* متصفح قديم */ }
  }
  return fetch(input, opts);
}
