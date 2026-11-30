// owner/capfree — satu file: metadata + kode fitur (gabungan dari engine3/plugins/owner/capfree.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "capfree",
  "command": [
    "capfree",
    "capgratis",
    "setfree"
  ],
  "category": "owner",
  "desc": "Mengecap banyak fitur sekaligus menjadi gratis",
  "usage": ".capfree <nama_fitur1> <nama_fitur2> ...",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 0,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/capfree", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/capfree.js'
  const __vxExports = {};
  const { getPlugin } = require("../../lib/ext/src/lib/vanxone-plugins.js");
  const { getDatabase } = require("../../lib/ext/src/lib/vanxone-database.js");
  
  const config = {
    name: "capfree",
    alias: ["capgratis", "setfree"],
    category: "owner",
    description: "Mengecap banyak fitur sekaligus menjadi gratis",
    usage: ".capfree <nama_fitur1> <nama_fitur2> ...",
    example: ".capfree hd jpm warn",
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 0,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    if (m.args.length === 0) {
      return m.reply(
        `🆓 *SISTEM CAP FREE*\n\n` +
        `Sistem untuk mengembalikan status akses banyak fitur sekaligus menjadi gratis secara publik.\n\n` +
        `*PENGGUNAAN:*\n` +
        `- *${m.prefix}capfree <nama_fitur1> <nama_fitur2> ...* — Bisa banyak sekaligus\n\n` +
        `*CONTOH PENGGUNAAN:*\n` +
        `- *${m.prefix}capfree hd jpm warn*\n\n` +
        `*PENJELASAN:*\n` +
        `Masukkan satu atau lebih nama fitur yang ingin digratiskan. Pisahkan dengan spasi.`
      );
    }
  
    await m.react("🕕");
    
    const db = getDatabase();
    const overrides = db.setting("capprem") || {};
    
    let successList = [];
    let failedList = [];
    
    for (const cmd of m.args) {
      const targetCommand = cmd.toLowerCase();
      const plugin = getPlugin(targetCommand);
      if (!plugin) {
        failedList.push(targetCommand);
      } else {
        overrides[plugin.config.name] = false;
        successList.push(plugin.config.name);
      }
    }
    
    db.setting("capprem", overrides);
    await db.save();
  
    await m.react("✅");
    
    let msg = `✅ *STATUS BERHASIL DIUBAH*\n\n`;
    if (successList.length > 0) {
      msg += `*Berhasil (FREE 🆓):*\n${successList.map(f => `- ${f}`).join("\n")}\n\n`;
    }
    if (failedList.length > 0) {
      msg += `*Gagal (Tidak ditemukan):*\n${failedList.map(f => `- ${f}`).join("\n")}\n\n`;
    }
    
    msg += `_Fitur di atas (yang berhasil) sekarang sudah bebas diakses semua member._`;
    
    return m.reply(msg.trim());
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => config });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
