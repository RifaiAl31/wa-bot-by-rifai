// premium/jadibot — satu file: metadata + kode fitur (gabungan dari engine1/plugins/premium/jadibot.js)
const __vx = require("../../lib/adapter/e1.js")
const __meta = {
  "name": "jadibot",
  "command": [
    "jadibot",
    "jbot",
    "rentbot"
  ],
  "category": "premium",
  "desc": "Jadikan nomor kamu sebagai bot sementara",
  "usage": ".jadibot",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "cooldown": 30,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __vx.plugin("premium/jadibot", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/jadibot.js'
  const module = { exports: {} }; const exports = module.exports;
  const hsAsset = require("../../lib/ext/src/lib/assets.js")
  const { startJadibot, isJadibotActive, resolveUserJid } = require("../../lib/ext/src/lib/jadibotManager.js")
  const config = require("../../lib/ext/config.js")
  const fs = require('fs')
  
  const pluginConfig = {
      name: 'jadibot',
      alias: ['jbot', 'rentbot'],
      category: 'premium',
      description: 'Jadikan nomor kamu sebagai bot sementara',
      usage: '.jadibot [nomor]',
      example: '.jadibot 628123456789',
      isOwner: false,
      isPremium: true,
      isGroup: false,
      isPrivate: false,
      cooldown: 30,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m, { sock, text }) {
      // nomor boleh diketik manual (.jadibot 628xxx); kalau tidak, nomor dibaca dari pengirim (LID di grup -> nomor HP)
      const manual = String(text || '').trim()
      let userJid
      try {
          userJid = await resolveUserJid(sock, m, m.sender, manual)
      } catch (error) {
          m.react('❌')
          return m.reply(`❌ *ᴊᴀᴅɪʙᴏᴛ ɢᴀɢᴀʟ*\n\n> ${error.message}`)
      }
  
      if (isJadibotActive(userJid)) {
          return sock.sendMessage(m.chat, {
              text: `⚠️ *ᴊᴀᴅɪʙᴏᴛ sᴜᴅᴀʜ ᴀᴋᴛɪꜰ*\n\n` +
                  `Bot kamu sudah berjalan.\n\n` +
                  `> Ketik \`${m.prefix}stopjadibot\` untuk menghentikan`,
              interactiveButtons: [
                  {
                      name: 'quick_reply',
                      buttonParamsJson: JSON.stringify({
                          display_text: '🛑 Stop Jadibot',
                          id: `${m.prefix}stopjadibot`
                      })
                  }
              ]
          }, { quoted: m })
      }
  
      let thumbnail = null
      hsAsset.tryBuffer('images/vx2').then(b => { if (b) thumbnail = b }).catch(() => {})
  
      await sock.sendMessage(m.chat, {
          text: `🤖 *ᴊᴀᴅɪʙᴏᴛ*\n\n` +
              `Mempersiapkan pairing code...\n\n` +
              `> 🕕 Tunggu beberapa detik\n` +
              `> 📱 Kode akan muncul untuk di-link ke WhatsApp kamu\n\n` +
              `⚠️ *ᴘᴇʀɪɴɢᴀᴛᴀɴ:*\n` +
              `> Bot sementara akan expired jika bot utama restart\n` +
              `> Jangan share pairing code ke siapapun`,
          contextInfo: {
          }
      }, { quoted: m })
  
      m.react('🕕')
  
      try {
          const result = await startJadibot(sock, m, userJid, true, manual)
          if (result.pairingCode) {
              m.react('✅')
          }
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
