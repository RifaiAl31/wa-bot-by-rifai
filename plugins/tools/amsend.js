// tools/amsend — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tools/amsend.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "amsend",
  "command": [
    "amsend",
    "sendam",
    "amremlink"
  ],
  "category": "tools",
  "desc": "Alias: kirim link AM (pakai .amprem)",
  "usage": ".amsend <email>  (redirect ke alur .amprem)",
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
module.exports = __vx.plugin("tools/amsend", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/amsend.js'
  const __vxExports = {};
  /** Digabung ke .amprem — alias amsend tetap jalan via amprem */
  const pluginConfig = {
    name: "amsend",
    alias: ["sendam", "amremlink"],
    category: "tools",
    description: "Alias: kirim link AM (pakai .amprem)",
    usage: ".amsend <email>  (redirect ke alur .amprem)",
    example: ".amsend email@gmail.com",
    isOwner: false,
    isPremium: false,
    isEnabled: true,
    cooldown: 5,
  };
  
  async function handler(m, { text, prefix }) {
    return m.reply(
      `ℹ️ *amsend + amverif sudah digabung*\n\n` +
        `Pakai: *${prefix || "."}amprem ${text || "<email>"}*\n\n` +
        `Alur: kirim email → reply magic link → auto verif.\n` +
        `Role: free (1x/hari) · member+ unlimited`
    );
  }
  const config = pluginConfig;
  
  const __vxDefault = { config: pluginConfig, handler };
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => config });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
