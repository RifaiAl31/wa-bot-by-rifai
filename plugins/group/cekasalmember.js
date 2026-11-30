// group/cekasalmember — satu file: metadata + kode fitur (gabungan dari engine7/plugins/group/cekasalmember.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "cekasalmember",
  "command": [
    "cekasalmember"
  ],
  "category": "group",
  "desc": "Imported from LUXURY V4.6",
  "usage": "",
  "owner": false,
  "group": true,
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __vx.plugin("group/cekasalmember", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekasalmember.js'
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: LUXURY\nFitur SC Bot LUXURY 👑";
  
  
  const pluginConfig = {
    name: "cekasalmember",
    alias: [],
    category: "group",
    description: "Imported from LUXURY V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };
  
  const handler = async (m, { conn, mess }) => {
    if (!m.isGroup) return m.reply(mess.group);
  
    const participants = await conn.groupMetadata(m.chat).then(res => res.participants);
  
    let countIndonesia = 0;
    let countMalaysia = 0;
    let countUSA = 0;
    let countOther = 0;
  
    for (const p of participants) {
      const phone = p.id.split('@')[0];
      if (phone.startsWith("62")) countIndonesia++;
      else if (phone.startsWith("60")) countMalaysia++;
      else if (phone.startsWith("1")) countUSA++;
      else countOther++;
    }
  
    const msg = `Jumlah Anggota Grup Berdasarkan Negara:
  
  • Indonesia: ${countIndonesia} 🇮🇩
  • Malaysia: ${countMalaysia} 🇲🇾
  • USA: ${countUSA} 🇺🇸
  • Lainnya: ${countOther} 🌍`;
  
    m.reply(msg);
  };
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
