// game/cekevo — fitur tambahan (plugins.zip), disesuaikan untuk LUXURY
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekevo",
    "evogun",
    "cekevogun",
    "evomax"
  ],
  "category": "game",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekevo",
  "usage": ""
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/freefire/cekevo", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/cekevo.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  let handler = async (m, {
    conn,
    usedPrefix,
    command,
    text,
    args
  }) => {
    if (!args[0]) {
      return m.reply(`🔫 *KALKULATOR EVO GUN MAX*\n\n*Format:* ${usedPrefix + command} <Target Level 2-8> [Token Saat Ini]\n*Contoh:* ${usedPrefix + command} 7 150\n*Contoh 2:* ${usedPrefix + command} 8 0`);
    }
  
    const targetLevel = parseInt(args[0]) || 7;
    const currentToken = parseInt(args[1]) || 0;
  
    await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
  
    try {
      const response = await fetch(`${global.web}/api/freefire/cekevo?apikey=${global.apikey?.vxapi}&level=${targetLevel}&token=${currentToken}`);
      const json = await response.json();
      if (!json.status || !json.result) {
        throw new Error(json.error || "Gagal menghitung token Evo Gun");
      }
  
      const r = json.result;
      const cost = r.cost_estimation || {};
  
      let card = `╭━━━〔 🔫 *EVO GUN MAX CHECKER* 〕━━━\n`;
      card += `┃ 🎯 *Target Level:* Level ${r.target_level}\n`;
      card += `┃ 📦 *Token Dimiliki:* ${r.current_tokens.toLocaleString('id-ID')} Token\n`;
      card += `┃ 🎯 *Total Dibutuhkan:* ${r.total_tokens_required.toLocaleString('id-ID')} Token\n`;
      card += `┃ 📉 *Kekurangan Token:* ${r.shortage_tokens.toLocaleString('id-ID')} Token\n`;
      card += `┃ 📊 *Progress:* ${r.progress_percentage}\n`;
      card += `┃\n`;
      card += `┃ 💎 *Estimasi Diamond:* ${cost.diamonds_formatted || '0 Diamond'}\n`;
      card += `┃ 💵 *Estimasi Uang:* ${cost.price_idr_formatted || 'Rp 0'}\n`;
      card += `┃\n`;
      card += `┃ 💬 *Status:* ${r.status_message}\n`;
      card += `╰━━━━━━━━━━━━━━━━━━━━━━━`;
  
      await m.reply(card);
      await conn.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
    } catch (e) {
      console.error('Cek Evo Error:', e);
      await conn.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      m.reply(`❌ *Gagal Cek Evo Gun:* ${e.message}`);
    }
  };
  
  handler.help = ["cekevo <level> [token]"];
  handler.tags = ["freefire"];
  handler.command = ["cekevo", "evogun", "cekevogun", "evomax"];
  
  handler.limit = 1;
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
