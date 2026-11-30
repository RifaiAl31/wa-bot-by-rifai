// premium/bataljadibot — satu file: metadata + kode fitur (gabungan dari engine7/plugins/premium/bataljadibot.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "bataljadibot",
  "command": [
    "bataljadibot",
    "canceljadibot",
    "stopjadibotstart"
  ],
  "category": "Premium",
  "desc": "Batalkan proses jadibot yang sedang dimulai",
  "usage": ".bataljadibot",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __vx.plugin("premium/bataljadibot", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/bataljadibot.js'
  const __vxExports = {};
  const cancelJadibot = new Set()
  
  const pluginConfig = {
    name: "bataljadibot",
    alias: ["canceljadibot", "stopjadibotstart"],
    category: "Premium",
    description: "Batalkan proses jadibot yang sedang dimulai",
    usage: ".bataljadibot",
    example: ".bataljadibot",
    isOwner: false,
    isPremium: true,
    isGroup: false,
    cooldown: 5,
    isEnabled: true,
  }
  
  async function handler(m) {
  
    const userJid = m.sender
  
    cancelJadibot.add(userJid)
  
    await m.reply(
  `🌸 *LUXURY NOTICE*
  
  Baik darling~
  
  Proses *jadibot* sudah
  LUXURY batalkan ya 💕
  
  Kalau ingin mencoba lagi
  silakan ketik *.jadibot* ✨`
    )
  
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "cancelJadibot", { enumerable: true, get: () => cancelJadibot });
  return __vxExports
})
