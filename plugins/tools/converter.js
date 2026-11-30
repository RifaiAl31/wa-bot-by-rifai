// tools/converter — satu file: metadata + kode fitur (gabungan dari engine3/plugins/tools/converter.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "converter",
  "command": [
    "converter"
  ],
  "category": "tools",
  "desc": "Convert file ke format lain",
  "usage": ".converter <format> (reply file)",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "admin": false,
  "botAdmin": false,
  "cooldown": 30,
  "energi": 3,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tools").split('\\').join('/')
module.exports = __vx.plugin("tools/converter", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/converter.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const { mconverter } = require("../../lib/ext/src/scraper/mconverter.e3.js");
  const { downloadContentFromMessage } = require("../../lib/ext/src/lib/baileys.js");
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.js"));
  const pluginConfig = {
    name: "converter",
    alias: ["convert", "konversi"],
    category: "tools",
    description: "Convert file ke format lain",
    usage: ".converter <format> (reply file)",
    example: ".converter mp3",
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 30,
    energi: 3,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const targetFormat = m.text?.trim()?.toLowerCase();
  
    if (!m.quoted && !m.isMedia) {
      return m.reply(
        `🔄 *ᴄᴏɴᴠᴇʀᴛᴇʀ*\n\n` +
          `> Reply file dengan format tujuan\n\n` +
          `*Format:*\n` +
          `> \`${m.prefix}converter <format>\`\n\n` +
          `*Contoh:*\n` +
          `> \`${m.prefix}converter mp3\`\n` +
          `> \`${m.prefix}converter mp4\`\n` +
          `> \`${m.prefix}converter png\`\n\n` +
          `*Cara pakai:*\n` +
          `> 1. Reply file yang mau diconvert\n` +
          `> 2. Ketik \`${m.prefix}converter <format>\``,
      );
    }
  
    if (!targetFormat) {
      return m.reply(
        `❌ Masukkan format tujuan!\n\n> Contoh: \`${m.prefix}converter mp3\``,
      );
    }
  
    const quoted = m.quoted;
    let mediaMessage = null;
    let filename = "file";
  
    if (quoted?.isMedia) {
      mediaMessage = quoted;
      filename = quoted.message?.[quoted.type]?.fileName || `file_${Date.now()}`;
    } else if (m.isMedia) {
      mediaMessage = m;
      filename = m.message?.[m.type]?.fileName || `file_${Date.now()}`;
    }
  
    if (!mediaMessage) {
      return m.reply(`❌ Reply file yang mau diconvert!`);
    }
  
    m.react("🕕");
    await m.reply(`🕕 *ᴍᴇɴɢᴜɴᴅᴜʜ ғɪʟᴇ...*`);
  
    try {
      const stream = await downloadContentFromMessage(
        mediaMessage.message[mediaMessage.type],
        mediaMessage.type.replace("Message", ""),
      );
  
      const chunks = [];
      for await (const chunk of stream) {
        chunks.push(chunk);
      }
      const buffer = Buffer.concat(chunks);
  
      const tempDir = path.join(process.cwd(), "temp");
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
  
      const ext = filename.split(".").pop() || "bin";
      const tempFile = path.join(tempDir, `convert_${Date.now()}.${ext}`);
      fs.writeFileSync(tempFile, buffer);
  
      await m.reply(`🔄 *ᴄᴏɴᴠᴇʀᴛɪɴɢ...*\n\n> ${ext} → ${targetFormat}`);
  
      const result = await mconverter.convert(tempFile, targetFormat);
  
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
  
      if (result.error) {
        m.react("❌");
        return m.reply(`❌ *ɢᴀɢᴀʟ ᴄᴏɴᴠᴇʀᴛ*\n\n> ${result.error}`);
      }
  
      const saluranId = config.saluran?.id || "120363424132521336@newsletter";
      const saluranName = config.saluran?.name || config.bot?.name || "LUXURY";
  
      await sock.sendMessage(
        m.chat,
        {
          document: { url: result.url },
          fileName: `converted_${Date.now()}.${targetFormat}`,
          mimetype: `application/${targetFormat}`,
          contextInfo: {
            forwardingScore: 9999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: saluranId,
              newsletterName: saluranName,
              serverMessageId: 127,
            },
          },
        },
        { quoted: m },
      );
  
      m.react("✅");
    } catch (err) {
      console.error("[Converter] Error:", err.message);
      m.react("☢");
      return m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
