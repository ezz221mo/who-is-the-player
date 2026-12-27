/* إعدادات اللعبة العامة — لا مفاتيح هنا أبدًا.
   مسار Gemini الاحتياطي مفعّل عبر بروكسي سيرفرلس على Vercel.
   المفتاح نفسه يبقى في متغيرات بيئة البروكسي فقط (GEMINI_API_KEY). */
window.GAME_CONFIG = {
  geminiProxyUrl: "https://who-is-the-player-gemini.vercel.app/api/ask"
};
