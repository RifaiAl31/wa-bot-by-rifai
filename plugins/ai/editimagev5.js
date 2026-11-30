// ai/editimagev5 — fitur tambahan (plugins.zip), disesuaikan untuk LUXURY
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "editimagev5"
  ],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur editimagev5",
  "usage": ".editimagev5 <prompt>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/ai/editimagev5", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/editimagev5.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  const uploadImage = __vxDef(require("../../lib/newlib/upload.js"));
  
  let handler = async (m, { conn, usedPrefix, command, args }) => {
    try {
      const prompt = args.join(' ');
      if (!prompt) return m.reply(`⚠️ Masukkan prompt editan!\nContoh: ${usedPrefix + command} ubah jadi rambut merah`);
      
      const q = m.quoted ? m.quoted : m;
      const mime = q?.msg?.mimetype || q?.mimetype || "";
      if (!/image/.test(mime)) {
        return m.reply(`⚠️ Reply gambar dengan caption ${usedPrefix + command} <prompt>`);
      }
      
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
      
      const media = await q.download();
      let url;
      try {
        url = await uploadImage(media);
      } catch (e) {
        return m.reply('❌ Gagal mengupload gambar ke server temporary. Coba lagi.');
      }
  
      const apiUrl = `${global.web}/api/ai/editimagev5?apikey=${global.apikey?.vxapi}`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url, prompt: prompt })
      });
      const json = await response.json();
      
      if (!json.status) {
        throw new Error(json.error || json.detail || json.message || "Gagal mendapatkan respons");
      }
      
      let resultUrl = json.data?.result_url || json.data?.url || json.result?.result_url || json.result?.url || json.data || json.result;
      if (Array.isArray(resultUrl)) resultUrl = resultUrl[0];
      if (typeof resultUrl === 'object' && resultUrl !== null) {
        resultUrl = resultUrl.url || resultUrl.result_url || JSON.stringify(resultUrl);
      }
      
      if (typeof resultUrl === 'string' && resultUrl.startsWith('http')) {
        await conn.sendMessage(m.chat, {
          image: { url: resultUrl },
          caption: `✅ *Edit Image V5 Success!*\n📝 *Prompt:* ${prompt}`
        }, { quoted: m }).catch(e => m.reply("Gagal mengirim media, ini linknya: " + resultUrl));
        await conn.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
      } else {
        throw new Error("Format URL hasil gambar tidak valid");
      }
    } catch (e) {
      console.error(e);
      await conn.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      m.reply("❌ Error: " + (e.message || "Terjadi kesalahan internal"));
    }
  };
  
  handler.premium = true;
  handler.help = ["editimagev5 <prompt>"];
  handler.command = ["editimagev5"];
  handler.tags = ["ai"];
  handler.limit = 2;
  
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
