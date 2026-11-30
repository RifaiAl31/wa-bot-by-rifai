// ai/ai-hyper — satu file: metadata + kode fitur (gabungan dari engine2/plugins/ai/ai-hyper.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "aihyper"
  ],
  "category": "tools",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur aihyper (dari LUXURY-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/ai-hyper", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ai-hyper.js'
  const __vxExports = {};
  
  let handler = async (m, { conn, text, usedPrefix, command }) => {
    await m.react('✨')
  
    if (!text) {
      return conn.reply(
        m.chat,
        `Example : ${usedPrefix + command} Halo`,
        m
      )
    }
  
    try {
      let url = `${global.APIs.faa}/faa/ai-hyper?text=${encodeURIComponent(text)}`
      let res = await fetch(url)
      let json = await res.json()
  
      if (!json.status) throw 'Gagal mengambil jawaban.'
  
      conn.reply(m.chat, json.result.trim(), m)
    } catch {
      conn.reply(m.chat, 'Terjadi kesalahan saat mengambil data.', m)
    }
  }
  
  handler.help = ['aihyper <text>']
  handler.tags = ['ai']
  handler.command = /^aihyper$/i
  handler.premium = true
  handler.limit = false
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
