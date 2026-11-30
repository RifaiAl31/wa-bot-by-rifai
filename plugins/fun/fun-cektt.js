// fun/fun-cektt — satu file: metadata + kode fitur (gabungan dari engine2/plugins/fun/fun-cektt.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekpentil"
  ],
  "category": "fun",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekpentil (dari LUXURY-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/fun-cektt", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/fun-cektt.js'
  const __vxExports = {};
  let handler = async (m, { conn, command, text }) => {
  	
      if (!text) return conn.reply(m.chat, '• *Example :* .cektt elaina', m)
  	
    conn.reply(m.chat, `
  ╭━━━━°「 *TT nya ${text}* 」°
  ┃
  ┊• Nama : ${text}
  ┃• TT : ${pickRandom(['Putih','Hitam','Putih mulus','Hytam banget','Karatan ☠️'])}
  ┊• Pentil : ${pickRandom(['Hytam','Pink','kecil','Perfect'])}
  ┃• Ukuran : ${pickRandom(['Tepos','Spek Nasi KFC','Tobrut','32','34','36'])}
  ╰═┅═━––––––๑
  `.trim(), m)
  }
  handler.help = ['cektt *<name>*']
  handler.tags = ['fun']
  handler.command = /^cekpentil|cektt/i
  
  handler.register = true
  
  const __vxDefault = handler
  
  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)]
  }
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
