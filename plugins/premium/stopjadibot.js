// premium/stopjadibot — satu file: metadata + kode fitur (gabungan dari engine1/plugins/premium/stopjadibot.js)
const __vx = require("../../lib/adapter/e1.js")
const __meta = {
  "name": "stopjadibot",
  "command": [
    "stopjadibot",
    "stopjbot",
    "endjadibot"
  ],
  "category": "premium",
  "desc": "Hentikan jadibot kamu",
  "usage": ".stopjadibot",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "cooldown": 10,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __vx.plugin("premium/stopjadibot", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/stopjadibot.js'
  const module = { exports: {} }; const exports = module.exports;
  const { stopJadibot, isJadibotActive, jadibotSessions, safeSend, resolveUserJid } = require("../../lib/ext/src/lib/jadibotManager.js")
  
  const pluginConfig = {
      name: 'stopjadibot',
      alias: ['stopjbot', 'endjadibot'],
      category: 'premium',
      description: 'Hentikan jadibot kamu',
      usage: '.stopjadibot',
      example: '.stopjadibot',
      isOwner: false,
      isPremium: true,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 0,
      isEnabled: true
  }
  
  function formatUptime(ms) {
      const seconds = Math.floor(ms / 1000)
      const minutes = Math.floor(seconds / 60)
      const hours = Math.floor(minutes / 60)
      if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`
      if (minutes > 0) return `${minutes}m ${seconds % 60}s`
      return `${seconds}s`
  }
  
  async function handler(m, { sock, text }) {
      // sender di grup bisa berupa @lid -> ubah ke nomor HP supaya cocok dengan sesi jadibot (nomor boleh diketik manual)
      let userJid
      try {
          userJid = await resolveUserJid(sock, m, m.sender, String(text || '').trim())
      } catch (error) {
          return m.reply(`❌ *ᴊᴀᴅɪʙᴏᴛ*\n\n> ${error.message.replace('.jadibot', m.prefix + 'stopjadibot')}`)
      }
      const id = userJid.replace(/@.+/g, '')
  
      if (!isJadibotActive(userJid)) {
          return sock.sendMessage(m.chat, {
              text: `❌ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴊᴀᴅɪʙᴏᴛ ᴀᴋᴛɪꜰ*\n\n` +
                  `Kamu belum punya jadibot yang berjalan.\n\n` +
                  `> Ketik \`${m.prefix}jadibot\` untuk memulai`,
              interactiveButtons: [
                  {
                      name: 'quick_reply',
                      buttonParamsJson: JSON.stringify({
                          display_text: '🤖 Mulai Jadibot',
                          id: `${m.prefix}jadibot`
                      })
                  }
              ]
          }, { quoted: m })
      }
  
      const session = jadibotSessions.get(id)
      if (session && session.ownerJid !== userJid && !m.isOwner) {
          return m.reply(`❌ *Gomen ne~* Kamu tidak bisa menghentikan jadibot orang lain~ 🥺`)
      }
  
      const uptime = session ? formatUptime(Date.now() - session.startedAt) : '-'
  
      m.react('🕕')
  
      try {
          await stopJadibot(userJid, false)
  
          m.react('✅')
          await safeSend(sock, m.chat, {
              text: `🛑 *ᴊᴀᴅɪʙᴏᴛ ᴅɪʜᴇɴᴛɪᴋᴀɴ*\n\n` +
                  `> 📱 Nomor: *@${id}*\n` +
                  `> ⏱️ Uptime: *${uptime}*\n` +
                  `> 💾 Session: *Disimpan*\n\n` +
                  `Session tersimpan — bisa diaktifkan ulang kapanpun.`,
              mentions: [userJid],
              interactiveButtons: [
                  {
                      name: 'quick_reply',
                      buttonParamsJson: JSON.stringify({
                          display_text: '🔄 Aktifkan Lagi',
                          id: `${m.prefix}jadibot`
                      })
                  }
              ]
          }, { quoted: m })
      } catch (error) {
          m.react('❌')
          await m.reply(`❌ *Gomen ne~* ✦\n\n> ${error.message}\n\n_Ai udah coba yang terbaik tapi gagal juga... coba lagi nanti ya~ 🌸_`)
      }
  }
  
  module.exports = {
      config: pluginConfig,
      handler
  }
  
  return module.exports
})
