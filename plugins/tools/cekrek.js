// tools/cekrek — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tools/cekrek.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "cekrek",
  "command": [
    "cekrek",
    "cekrekening"
  ],
  "category": "tools",
  "desc": "Imported from LUXURY V4.6",
  "usage": "",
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
module.exports = __vx.plugin("tools/cekrek", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekrek.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: LUXURY\nFitur SC Bot LUXURY 👑";
  
  
  const axios = __vxDef(require("axios"));
  
  const pluginConfig = {
    name: "cekrek",
    alias: ["cekrekening"],
    category: "tools",
    description: "Imported from LUXURY V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { text, prefix, command }) {
      const usedPrefix = prefix || m.prefix || ".";
    if (!text) {
      throw `Contoh:\n${usedPrefix + command} Dana|0855xxxxx`
    }
  
    let [bank, number] = text.split('|')
  
    if (!bank || !number) {
      throw `Format salah!\n\nContoh:\n${usedPrefix + command} Dana|0855xxxx`
    }
  
    try {
      let { data } = await axios.get('https://api.nexray.eu.cc/information/check-rekening', {
        params: {
          number: number.trim(),
          bank: bank.trim()
        }
      })
  
      let result = data.result || {}
  
      let teks = `❏ Cek Rekening
  
  ❏ Bank : ${bank}
  ❏ Nomor : ${number}
  ❏ Status : ${result.success ? 'Valid' : 'Tidak Valid'}
  ❏ Pesan : ${result.error?.message || result.message || '-'}
  
  ❏ Response Time : ${data.response_time || '-'}`
  
      m.reply(teks)
  
    } catch (e) {
      console.error(e)
      m.reply('Gagal melakukan pengecekan rekening.')
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
