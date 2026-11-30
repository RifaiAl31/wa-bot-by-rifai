// main/benefitpremium — satu file: metadata + kode fitur (gabungan dari engine7/plugins/main/benefitpremium.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "benefitpremium",
  "command": [
    "benefitpremium",
    "premiumbenefits",
    "premiumfitur",
    "benefitprem"
  ],
  "category": "info",
  "desc": "Lihat penjelasan dan daftar fitur khusus Premium",
  "usage": ".benefitpremium",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 0,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/main").split('\\').join('/')
module.exports = __vx.plugin("main/benefitpremium", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/benefitpremium.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const { getAllPlugins } = require("../../lib/ext/src/lib/vanxone-plugins.e7.js");
  const config = __vxDef(require("../../lib/ext/config.e7.js"));
  const pluginConfig = {
      name: 'benefitpremium',
      alias: ['premiumbenefits', 'premiumfitur', 'benefitprem'],
      category: 'main',
      description: 'Lihat penjelasan dan daftar fitur khusus Premium',
      usage: '.benefitpremium',
      isOwner: false,
      isGroup: false,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const plugins = getAllPlugins()
      const premiumCommands = plugins.filter(p => p.config.isPremium && p.config.isEnabled)
      
      const seen = new Set()
      const commandList = []
      for (const p of premiumCommands) {
          const names = Array.isArray(p.config.name) ? p.config.name : [p.config.name]
          for (const name of names) {
              if (!name || seen.has(name)) continue
              seen.add(name)
              commandList.push(`• *${config.command?.prefix || '.'}${name}*`)
          }
      }
      commandList.sort()
      
      const totalCommands = commandList.length
      const defaultLimit = config.limits?.default || 25
      const premiumLimit = config.limits?.premium || 100
      
      const message = 
          `⭐ *ᴀᴘᴀ ɪᴛᴜ ᴘʀᴇᴍɪᴜᴍ?*\n\n` +
          `Premium adalah *user berbayar* yang mendapatkan akses ke fitur eksklusif dan keuntungan lebih.\n\n` +
          `╭┈┈⬡「 💎 *ᴋᴇᴜɴᴛᴜɴɢᴀɴ ᴘʀᴇᴍɪᴜᴍ* 」\n` +
          `┃ ✦ \`\`\`Limit harian: ${premiumLimit}x (vs ${defaultLimit}x user biasa)\`\`\`\n` +
          `┃ ✦ \`\`\`Cooldown lebih rendah\`\`\`\n` +
          `┃ ✦ \`\`\`Akses fitur eksklusif\`\`\`\n` +
          `┃ ✦ \`\`\`Prioritas response\`\`\`\n` +
          `┃ ✦ \`\`\`No watermark di beberapa fitur\`\`\`\n` +
          `┃ ✦ \`\`\`Support prioritas\`\`\`\n` +
          `╰┈┈┈┈┈┈┈┈⬡\n\n` +
          `╭┈┈⬡「 ⚙️ *ᴄᴀʀᴀ ᴍᴇɴᴅᴀᴘᴀᴛᴋᴀɴ* 」\n` +
          `┃ \`Premium didapatkan melalui:\`\n` +
          `┃ • Hubungi owner bot\n` +
          `┃ • \`\`\`${config.command?.prefix || '.'}addprem <nomor> <durasi>\`\`\`\n` +
          `┃ • Contoh: .addprem 628xxx 30d\n` +
          `╰┈┈┈┈┈┈┈┈⬡\n\n` +
          `╭┈┈⬡「 📋 *ᴅᴀꜰᴛᴀʀ ᴄᴏᴍᴍᴀɴᴅ ᴘʀᴇᴍɪᴜᴍ* 」\n` +
          `┃ \`Total: ${totalCommands} command\`\n` +
          `┃\n` +
          (totalCommands > 0 
              ? commandList.map(cmd => `┃ ${cmd}`).join('\n')
              : `┃ Semua command bisa diakses user biasa`) +
          `\n╰┈┈┈┈┈┈┈┈⬡\n\n` +
          `Mau Upgrade? silahkan hubungi owner bot\n${config.owner.number.map(num => `- wa.me/${num}`).join('\n') }`
      
      await m.reply(message)
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
