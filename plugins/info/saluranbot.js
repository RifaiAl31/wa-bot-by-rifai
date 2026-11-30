// main/saluranbot — satu file: metadata + kode fitur (gabungan dari engine7/plugins/main/saluranbot.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "saluran",
  "command": [
    "saluran",
    "channel",
    "ch",
    "joinch"
  ],
  "category": "info",
  "desc": "Join saluran resmi LUXURY 😈",
  "usage": ".saluran",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/main").split('\\').join('/')
module.exports = __vx.plugin("main/saluranbot", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/saluranbot.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const FEATURE_CREDIT = "Fitur By: LUXURY\nFitur SC Bot LUXURY 👑";
  const pluginConfig = {
      name: 'saluran',
      alias: ['channel','ch','joinch'],
      category: 'main',
      description: 'Join saluran resmi LUXURY 😈',
      usage: '.saluran',
      cooldown: 5,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
  
      const chBot = 'https://whatsapp.com/channel/0029Vb7JOvhEwEjnQgO8Ui3d'
      const chOwner = 'https://whatsapp.com/channel/0029Vb7JOvhEwEjnQgO8Ui3d'
      const chSticker = 'https://whatsapp.com/channel/0029Vb7JOvhEwEjnQgO8Ui3d'
  
      // 🖼️ ambil gambar
      const imgPath = path.join(process.cwd(), 'assets', 'images', 'vanxone2.jpg')
      let imageBuffer = null
  
      if (fs.existsSync(imgPath)) {
          imageBuffer = fs.readFileSync(imgPath)
      } else {
          return m.reply('❌ Gambar vanxone2.jpg gak ditemukan di assets/images/')
      }
  
      const caption = 
  `╭━━━〔 💗 LUXURY CHANNEL 💗 〕━━━⬣
  ┃
  ┃ Ara ara~ 😏
  ┃ Kamu mau tetap dekat denganku kan, darling?
  ┃
  ┃ Jangan sampai ketinggalan info penting ya…
  ┃ Aku gak suka kalau kamu telat tau sesuatu 😌
  ┃
  ┣━━━〔 📢 WAJIB DI IKUTI 〕━━━⬣
  ┃ 💗 Saluran Bot (WAJIB)
  ┃ Tempat update, info, dan fitur baru!
  ┃
  ┃ ⚠️ Tidak join?
  ┃ ➜ Fitur bisa dibatasi 😈
  ┃
  ┣━━━〔 🌸 OPTIONAL 〕━━━⬣
  ┃ 👑 Saluran Owner
  ┃ Liat update & behind the scene~
  ┃
  ┃ 🎭 Saluran Sticker LUXURY
  ┃ Biar chat kamu makin hidup 💕
  ┃
  ╰━━━⬣
  “Kalau kamu mengabaikanku…
  aku bisa saja mengabaikanmu juga, darling 😌💔”
  `
  
      try {
  
          await sock.sendMessage(m.chat, {
              image: imageBuffer,
              caption: caption,
              footer: 'LUXURY 💗',
              interactiveButtons: [
                  {
                      name: 'cta_url',
                      buttonParamsJson: JSON.stringify({
                          display_text: '💗 Join Saluran Bot',
                          url: chBot
                      })
                  },
                  {
                      name: 'cta_url',
                      buttonParamsJson: JSON.stringify({
                          display_text: '👑 Saluran Owner',
                          url: chOwner
                      })
                  },
                  {
                      name: 'cta_url',
                      buttonParamsJson: JSON.stringify({
                          display_text: '🎭 Sticker LUXURY',
                          url: chSticker
                      })
                  }
              ]
          }, { quoted: m })
  
      } catch (err) {
          console.log(err)
          m.reply('❌ Gagal kirim saluran 😢')
      }
  
  }
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
