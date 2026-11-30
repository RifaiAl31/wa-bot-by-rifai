// random/couple — satu file: metadata + kode fitur (gabungan dari engine3/plugins/random/couple.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "ppcouple",
  "command": [
    "ppcouple",
    "cp",
    "ppcp"
  ],
  "category": "fun",
  "desc": "Random gambar pp couple",
  "usage": ".ppcouple",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 2,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/random").split('\\').join('/')
module.exports = __vx.plugin("random/couple", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/couple.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  const { downloadMediaMessage } = require("../../lib/ext/src/lib/baileys.js");
  const fs = __vxDef(require("fs"));
  const axios = __vxDef(require("axios"));
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.js"));
  const pluginConfig = {
      name: 'ppcouple',
      alias: ['cp', 'ppcp'],
      category: 'random',
      description: 'Random gambar pp couple',
      usage: '.ppcouple',
      isGroup: true,
      isBotAdmin: false,
      isAdmin: false,
      cooldown: 10,
      energi: 2,
      isEnabled: true
  };
  
  async function handler(m, { sock }) {
     try {
          const res = await axios.get(`https://api.deline.web.id/random/ppcouple`)
          const data = res.data.result
          const cowo = data.cowo
          const cewe = data.cewe
          await sock.sendMessage(m.chat, {
              albumMessage: [
                  {
                      image: { url: cowo },
                  },
                  {
                      image: { url: cewe },
                  }
              ]
          }, { quoted: m })
     } catch (error) {
      m.reply(te(m.prefix, m.command, m.pushName))
     }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
