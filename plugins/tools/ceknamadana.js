// tools/ceknamadana — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tools/ceknamadana.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "ceknamadana",
  "command": [
    "ceknamadana",
    "cekdana"
  ],
  "category": "tools",
  "desc": "Cek Nama Pengguna Dana",
  "usage": ".cekdana",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tools").split('\\').join('/')
module.exports = __vx.plugin("tools/ceknamadana", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ceknamadana.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e7.js"));
  const pluginConfig = {
      name: 'ceknamadana',
      alias: ['cekdana'],
      category: 'tools',
      description: 'Cek Nama Pengguna Dana',
      usage: '.cekdana',
      example: '.cekdana',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 3,
      energi: 1,
      isEnabled: true
  }
  
  function isNumeric(str) {
    return !isNaN(str) && !isNaN(parseFloat(str));
  }
  
  async function handler(m, { sock }) {
      const text = m.text
      if(!text) return m.reply(`🌲 *NOTE*\n\n\`\`\`Parameter wajib diisi\`\`\`\n\n> Contoh: *${m.prefix}ceknamadana 08xxxx*`)
      if(!isNumeric(text)) return m.reply("🌿 *Hei Sobat, Hanya nomor yang di perbolehkan*")
      const nomorDana = text?.replace?.("62", "08")
      try {
          let { data } = await axios.get('https://api.pitucode.com/cek-name-e-wallet-id-v2?bank=DANA&accountNumber='+nomorDana, {
        headers: {
    "x-api-key": ((global.apiKeys && global.apiKeys.pitucode) || '')
  }
    })
          await m.reply(`🌿 *BERHASIL*\n\n- Nama dana dari nomor \`${nomorDana}\` adalah *${data.data.customer_name}*`)
      } catch (error) {
          console.error('Example Plugin Error:', error)
          await m.reply(`❌ *GAGAL*\n\n> ${error.message}`)
      }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
