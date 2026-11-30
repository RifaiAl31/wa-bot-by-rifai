// owner/addpremall — satu file: metadata + kode fitur (gabungan dari engine3/plugins/owner/addpremall.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "addpremall",
  "command": [
    "addpremall",
    "addpremiumall",
    "setpremall"
  ],
  "category": "owner",
  "desc": "Menambahkan semua member grup ke premium",
  "usage": ".addprem all",
  "owner": true,
  "group": true,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/addpremall", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/addpremall.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  const { getDatabase } = require("../../lib/ext/src/lib/vanxone-database.js");
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.js"));
  const pluginConfig = {
      name: 'addpremall',
      alias: ['addpremiumall', 'setpremall'],
      category: 'owner',
      description: 'Menambahkan semua member grup ke premium',
      usage: '.addprem all',
      example: '.addprem all',
      isOwner: true,
      isPremium: false,
      isGroup: true,
      isPrivate: false,
      cooldown: 10,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      try {
          const groupMeta = m.groupMetadata
          const participants = groupMeta.participants || []
          
          if (participants.length === 0) {
              return m.reply(`❌ *ɢᴀɢᴀʟ*\n\n> Tidak ada member di grup ini`)
          }
          
          await m.react('🕕')
          
          const db = getDatabase()
          if (!db.data.premium) db.data.premium = []
          
          let addedCount = 0
          let alreadyPremCount = 0
          
          for (const participant of participants) {
              const number = participant.jid?.replace(/[^0-9]/g, '') || ''
              
              if (!number) continue
              
              if (db.data.premium.includes(number)) {
                  alreadyPremCount++
                  continue
              }  
              db.data.premium.push(number)
              
              const jid = number + '@s.whatsapp.net'
              const premLimit = config.limits?.premium || 100
              const user = db.getUser(jid) || db.setUser(jid)
              
              user.energi = premLimit
              user.isPremium = true
              
              db.setUser(jid, user)
              db.updateExp(jid, 200000)
              db.updateKoin(jid, 20000)
              addedCount++
          }
          
          db.save()
          
          await m.react('💎')
          await m.reply(
              `💎 *ᴀᴅᴅ ᴘʀᴇᴍɪᴜᴍ ᴀʟʟ*\n\n` +
              `╭┈┈⬡「 📋 *ʜᴀsɪʟ* 」\n` +
              `┃ 👥 ᴛᴏᴛᴀʟ ᴍᴇᴍʙᴇʀ: \`${participants.length}\`\n` +
              `┃ ✅ ᴅɪᴛᴀᴍʙᴀʜᴋᴀɴ: \`${addedCount}\`\n` +
              `┃ ⏭️ sᴜᴅᴀʜ ᴘʀᴇᴍɪᴜᴍ: \`${alreadyPremCount}\`\n` +
              `┃ 💎 ᴛᴏᴛᴀʟ ᴘʀᴇᴍɪᴜᴍ: \`${db.data.premium.length}\`\n` +
              `╰┈┈⬡\n\n` +
              `> Grup: ${groupMeta.subject}`
          )
          
      } catch (error) {
          await m.react('☢')
          await m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
