// premium/ewe — satu file: metadata + kode fitur (gabungan dari engine7/plugins/premium/ewe.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "ewe",
  "command": [
    "ewe",
    "anu"
  ],
  "category": "Premium",
  "desc": "Imported from LUXURY V4.6",
  "usage": "",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __vx.plugin("premium/ewe", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ewe.js'
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: LUXURY\nFitur SC Bot LUXURY 👑";
  
  
  const pluginConfig = {
    name: "ewe",
    alias: ["anu"],
    category: "Premium",
    description: "Imported from LUXURY V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
      const conn = sock;
      let user = global.db.data.users[m.sender]
      global.db.data.users[m.sender].money = 10000
      global.db.data.users[m.sender].warn += 1
      global.db.data.users[m.sender].exp = 1000
  
      let eve = `Hasil Ngewe
  Money: Rp10.000
  Exp: 1000
  Warn: 1
  Order: Berhasil`
  
      const arr = [
          { text: `*Mencari Cewe Michat*`, timeout: 5000 },
          { text: `*Mendapatkan Tobrut Sange*`, timeout: 4000 },
          { text: `*Mulai Menusuk memek nya🍆*`, timeout: 3000 },
          { text: `*Sedikit lagi dia muncrat💦*`, timeout: 3000 },
          { text: `*Crotttt💦💦*`, timeout: 2000 },
          { text: `*ahhh ahhh*`, timeout: 2000 },
          { text: `*${eve}*`, timeout: 3000 },
      ];
  
      const lll = await conn.sendMessage(m.chat, { text: '...' }, { quoted: m });
  
      for (let i = 0; i < arr.length; i++) {
          await new Promise(resolve => setTimeout(resolve, arr[i].timeout));
          await conn.relayMessage(m.chat, {
              protocolMessage: {
                  key: lll.key,
                  type: 14,
                  editedMessage: {
                      conversation: arr[i].text
                  }
              }
          }, {});
      }    
  }
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
