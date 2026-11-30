// game/cekprime — fitur tambahan (plugins.zip), disesuaikan untuk LUXURY
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekprime",
    "ffprime",
    "sultanff"
  ],
  "category": "game",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekprime",
  "usage": ".cekprime <points>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/freefire/cekprime", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/cekprime.js"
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
    const points = (text || args.join(' ')).replace(/[^0-9]/g, '').trim();
    if (!points) {
      return m.reply(`👑 *KALKULATOR PRIME POINTS FREE FIRE*\n\n*Format:* ${usedPrefix + command} <Jumlah Prime Points>\n*Contoh:* ${usedPrefix + command} 100000\n*Contoh 2:* ${usedPrefix + command} 1500000`);
    }
  
    await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
  
    try {
      const response = await fetch(`${global.web}/api/freefire/cekprime?apikey=${global.apikey?.vxapi}&points=${encodeURIComponent(points)}`);
      const json = await response.json();
      if (!json.status || !json.result) {
        throw new Error(json.error || "Gagal menghitung Prime Points");
      }
  
      const r = json.result;
      const fin = r.financial_estimation || {};
      const nxt = r.next_tier || {};
  
      let card = `╭━━━〔 👑 *FF PRIME POINTS CALCULATOR* 〕━━━\n`;
      card += `┃ 🌟 *Prime Points:* ${r.prime_points_formatted} Poin\n`;
      card += `┃ 🏆 *Tier Sultan:* ${r.tier_name} (${r.tier_title})\n`;
      card += `┃ 💎 *Setara Diamond:* ${fin.diamonds_formatted || '0 Diamond'}\n`;
      card += `┃ 💵 *Estimasi Uang Top Up:* ${fin.total_spent_formatted || 'Rp 0'}\n`;
      card += `┃\n`;
  
      if (nxt.target_tier) {
        card += `┃ 🚀 *Tier Berikutnya:* ${nxt.target_tier} (Lv.${nxt.target_level})\n`;
        card += `┃ 📉 *Kekurangan Poin:* ${nxt.shortage_points.toLocaleString('id-ID')} Poin lagi\n`;
        card += `┃ 💰 *Biaya Tambahan:* ${nxt.shortage_cost_formatted || 'Rp 0'}\n`;
        card += `┃\n`;
      }
  
      card += `┃ 📌 *Catatan:* Dihitung berdasarkan nilai konversi top-up resmi Free Fire (~Rp 140/point).\n`;
      card += `╰━━━━━━━━━━━━━━━━━━━━━━━`;
  
      await m.reply(card);
      await conn.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
    } catch (e) {
      console.error('Cek Prime Error:', e);
      await conn.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      m.reply(`❌ *Gagal Cek Prime Points:* ${e.message}`);
    }
  };
  
  handler.help = ["cekprime <points>"];
  handler.tags = ["freefire"];
  handler.command = ["cekprime", "ffprime", "primeff", "sultanff"];
  
  handler.limit = 1;
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
