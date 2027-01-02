// رقم النسخة بيتحسب مرة واحدة أول البيلد (شوف astro.config.mjs) وبيتحط في
// <meta name="build">. لو الرقم اللي في التاب القديم اتغيّر، الـrouter بيعمل
// تحميل كامل بدل ما يبدّل الـbody ويسيب ستايل قديم.
export const BUILD_ID = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';
