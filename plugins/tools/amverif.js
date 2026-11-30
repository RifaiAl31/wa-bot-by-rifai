// tools/amverif — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tools/amverif.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "amverif",
  "command": [
    "amverif",
    "ampverif",
    "verifyam",
    "amverify"
  ],
  "category": "tools",
  "desc": "Alias: verifikasi AM (pakai .amprem)",
  "usage": ".amverif → gunakan .amprem",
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tools").split('\\').join('/')
module.exports = __vx.plugin("tools/amverif", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/amverif.js'
  const __vxExports = {};
  /** Digabung ke .amprem */
  const pluginConfig = {
    name: "amverif",
    alias: ["ampverif", "verifyam", "amverify"],
    category: "tools",
    description: "Alias: verifikasi AM (pakai .amprem)",
    usage: ".amverif → gunakan .amprem",
    isOwner: false,
    isPremium: false,
    isEnabled: true,
    cooldown: 5,
  };
  
  async function handler(m, { prefix }) {
    return m.reply(
      `ℹ️ Verifikasi digabung ke *${prefix || "."}amprem*\n` +
        `Reply magic link pada sesi amprem, atau ikuti instruksi bot.`
    );
  }
  const config = pluginConfig;
  
  const __vxDefault = { config: pluginConfig, handler };
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => config });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
