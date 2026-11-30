// fun/respon — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/respon.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "autovanxone",
  "command": [
    "autovanxone"
  ],
  "category": "fun",
  "desc": "Auto respon jika ada yang menyebut LUXURY",
  "usage": ".autovanxone on/off",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/respon", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/respon.js'
  const __vxExports = {};
  const pluginConfig = {
      name: "autovanxone",
      alias: [],
      category: "fun",
      description: "Auto respon jika ada yang menyebut LUXURY",
      usage: ".autovanxone on/off",
      example: ".autovanxone on",
      cooldown: 3
  }
  
  // global agar tidak reset saat hot reload
  if (!global.autoLUXURY) global.autoLUXURY = false
  
  async function handler(m) {
  
      const text = (m.text || "").toLowerCase()
      const args = text.split(" ")[1]
  
      if (!args) {
          return m.reply(
  `╭─〔 ❤️ LUXURY AUTO RESPON 〕
  │
  │ 📌 Perintah:
  │ • .autovanxone on
  │ • .autovanxone off
  │
  │ LUXURY akan otomatis
  │ merespon jika namanya disebut.
  │
  ╰────────────`
          )
      }
  
      if (args === "on") {
          global.autoLUXURY = true
  
          return m.reply(
  `╭─〔 ❤️ LUXURY 〕
  │
  │ Ara ara~
  │ Auto respon sekarang *AKTIF*
  │
  │ Panggil aku kapan saja
  │ Darling~
  │
  ╰────────────`
          )
      }
  
      if (args === "off") {
          global.autoLUXURY = false
  
          return m.reply(
  `╭─〔 LUXURY 〕
  │
  │ Hmph!
  │ Auto respon dimatikan.
  │
  │ Sampai jumpa Darling~
  │
  ╰────────────`
          )
      }
  
  }
  
  async function before(m, { sock }) {
  
      if (!global.autoLUXURY) return
  
      const text = (m.text || "").toLowerCase()
  
      const trigger = [
  
          "LUXURY",
          "LUXURY",
          "02",
          "LUXURY",
          "zero2",
          "LUXURY ai",
          "LUXURY ai",
          "bot LUXURY",
          "LUXURY bot",
          "02 ai",
          "darling LUXURY",
          "vanxoneoo",
          "LUXURYoo",
          "02 darling",
          "LUXURY chan",
          "vanxone-chan"
  
      ]
  
      if (!trigger.some(v => text.includes(v))) return
  
      const name = m.pushName || "Darling"
  
      const respon = [
  
  `╭─〔 ❤️ LUXURY 〕
  │
  │ Ara ara~
  │ ${name} memanggilku?
  │
  │ Ada yang bisa
  │ LUXURY bantu?
  │
  ╰────────────`,
  
  `╭─〔 LUXURY 〕
  │
  │ Fufu~
  │ Aku mendengar
  │ namaku disebut.
  │
  │ Halo ${name}.
  │
  ╰────────────`,
  
  `╭─〔 LUXURY 〕
  │
  │ Eh?
  │ ${name} kangen aku ya?
  │
  │ Darling lucu~
  │
  ╰────────────`,
  
  `╭─〔 LUXURY 〕
  │
  │ Ara ara~
  │ Jangan panggil aku
  │ sembarangan.
  │
  │ ...tapi kalau kamu
  │ boleh ${name}.
  │
  ╰────────────`,
  
  `╭─〔 LUXURY 〕
  │
  │ Hmph!
  │ Siapa yang memanggil
  │ LUXURY?
  │
  │ Oh ternyata kamu~
  │
  ╰────────────`,
  
  `╭─〔 LUXURY 〕
  │
  │ Darling ${name}~
  │ Kamu memanggilku?
  │
  │ Aku datang ❤️
  │
  ╰────────────`,
  
  `╭─〔 LUXURY 〕
  │
  │ Fufu~
  │ Aku merasa
  │ seseorang menyebutku.
  │
  │ Hai ${name}.
  │
  ╰────────────`,
  
  `╭─〔 LUXURY 〕
  │
  │ Eh ${name}!
  │ Kamu memanggil
  │ LUXURY?
  │
  │ Aku disini~
  │
  ╰────────────`
  
  ]
  
      const random = respon[Math.floor(Math.random() * respon.length)]
  
      await sock.sendMessage(m.chat, { text: random }, { quoted: m })
  
  }
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "before", { enumerable: true, get: () => before });
  return __vxExports
})
