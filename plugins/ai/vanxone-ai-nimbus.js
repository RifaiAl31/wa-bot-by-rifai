// ai/luxury — satu file: metadata + kode fitur (gabungan dari engine3/plugins/ai/luxury.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "luxury",
  "command": [
    "luxury",
    "vanxoneai",
    "vanxone-ai",
    "luxury-ai"
  ],
  "category": "ai",
  "desc": "Chat dengan LUXURY — Asisten bot cerdas",
  "usage": ".luxury <pertanyaan>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 2,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/luxury", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/luxury.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const { UnlimitedAI } = require("../../lib/ext/src/scraper/unlimitedai.js");
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.js"));
  
  const pluginConfig = {
    name: "luxury",
    alias: ["vanxoneai", "LUXURY"],
    category: "ai",
    description: "Chat dengan LUXURY — Asisten bot cerdas",
    usage: ".luxury <pertanyaan>",
    example: ".luxury Apa itu Node.js?",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 2,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const text = m.args.join(" ");
    if (!text) {
      return m.reply(
        `🤖 *LUXURY*\n\n` +
          `> Asisten cerdas siap membantu\n\n` +
          `*PENGGUNAAN:*\n` +
          `> *${m.prefix}luxury <pertanyaan>*\n\n` +
          `*CONTOH:*\n` +
          `> *${m.prefix}luxury Apa itu Node.js?*`
      );
    }
  
    await m.react("🕕");
  
    try {
      const result = await UnlimitedAI(text, "luxury");
  
      if (!result.status) {
        await m.react("☢");
        return m.reply(`❌ *LUXURY Error*\n\n> ${result.error || "Gagal mendapatkan respons"}`);
      }
  
      await m.react("✅");
      const reply = result.answer;
      await m.reply(reply.length > 4096 ? reply.slice(0, 4096) + "..." : reply);
    } catch (e) { globalThis.__vanxoneCatch?.(e);
      console.error(e);
      await m.react("☢");
      m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
