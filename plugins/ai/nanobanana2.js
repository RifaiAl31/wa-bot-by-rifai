// ai/nanobanana2 — fitur tambahan (plugins.zip), disesuaikan untuk LUXURY
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "nanobanana2"
  ],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur nanobanana2",
  "usage": ".nanobanana2 <prompt/reply image>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/ai/nanobanana2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/nanobanana2.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  const uploadImage = __vxDef(require("../../lib/newlib/upload.js"));
  
  let handler = async (m, { conn, usedPrefix, command, text }) => {
    try {
      const q = m.quoted ? m.quoted : m;
      const mime = q?.msg?.mimetype || q?.mimetype || "";
      let imgUrl = "";
      let prompt = text ? text.trim() : "";
      
      if (/image/.test(mime)) {
        await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
        const media = await q.download();
        imgUrl = await uploadImage(media);
      }
      
      if (!prompt) return m.reply(`⚠️ Masukkan prompt editan Nano Banana 2!\nContoh: ${usedPrefix + command} futuristic cyberpunk girl`);
      
      if (!m.quoted || !/image/.test(mime)) {
        await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
      }
      
      const apiUrl = `${global.web}/api/ai/nanobanana2?apikey=${global.apikey?.vxapi}&url=${encodeURIComponent(imgUrl)}&prompt=${encodeURIComponent(prompt)}`;
      const response = await fetch(apiUrl);
      const json = await response.json();
      
      let resultUrl = json.data?.image || json.data?.url || json.data?.image_url || json.result?.image || json.result?.url || json.data || json.result;
      if (Array.isArray(resultUrl)) resultUrl = resultUrl[0];
      if (typeof resultUrl === 'object' && resultUrl !== null) {
        resultUrl = resultUrl.url || resultUrl.image || JSON.stringify(resultUrl);
      }
      
      if (json.status && typeof resultUrl === 'string' && resultUrl.startsWith('http')) {
        await conn.sendMessage(m.chat, {
          image: { url: resultUrl },
          caption: `✅ *Nano Banana 2 Success!*\n📝 *Prompt:* ${prompt}`
        }, { quoted: m }).catch(e => m.reply("Gagal mengirim media, ini linknya: " + resultUrl));
        await conn.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
      } else {
        throw new Error(json.error || json.message || "Gagal memproses gambar");
      }
    } catch (e) {
      console.error(e);
      await conn.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      m.reply("❌ Error: " + (e.message || e));
    }
  };
  
  handler.help = ["nanobanana2 <prompt/reply image>"];
  handler.premium = true;
  handler.command = ["nanobanana2"];
  handler.tags = ["ai"];
  handler.limit = 1;
  
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
