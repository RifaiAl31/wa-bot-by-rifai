// group/htpremium — satu file: metadata + kode fitur (gabungan dari engine8/plugins/group/htpremium.js)
const __vx = require("../../lib/adapter/e8.js")
const __meta = {
  "name": "htpremium",
  "command": [
    "htpremium",
    "hidetagpremium",
    "htprem"
  ],
  "category": "group",
  "desc": "Hidetag dengan support reply pesan (teks/media)",
  "usage": ".htprem [pesan] atau reply pesan",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": true,
  "botAdmin": false,
  "cooldown": 30,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __vx.plugin("group/htpremium", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/htpremium.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const { getParticipantJids } = require("../../lib/ext/src/lib/vanxone-lid.e8.js");
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.e8.js"));
  const pluginConfig = {
      name: ['htpremium', 'hidetagpremium', 'htprem'],
      category: 'group',
      description: 'Hidetag dengan support reply pesan (teks/media)',
      usage: '.htprem [pesan] atau reply pesan',
      example: '.htprem atau reply pesan lalu .htprem',
      isOwner: false,
      isPremium: false,
      isGroup: true,
      isPrivate: false,
      cooldown: 30,
      energi: 0,
      isEnabled: true,
      isAdmin: true,
      isBotAdmin: false
  }
  
  async function handler(m, { sock }) {
      try {
          const groupMeta = m.groupMetadata
          const participants = groupMeta.participants || []
          const mentions = getParticipantJids(participants)
          const quoted = m.quoted
          const [cmd, text] = m.text?.split('|')
          if (quoted) {
              const qMsg = quoted.message || {}
              const type = Object.keys(qMsg)[0]
              if (type === 'imageMessage') {
                  const media = await quoted.download()
                  const caption = qMsg.imageMessage?.caption || text || ''
                  return sock.sendMessage(m.chat, {
                      image: media,
                      caption,
                      mentions
                  })
              }
              if (type === 'videoMessage') {
                  const media = await quoted.download()
                  const caption = qMsg.videoMessage?.caption || text || ''
                  return sock.sendMessage(m.chat, {
                      video: media,
                      caption,
                      mentions
                  })
              }
              if (type === 'stickerMessage') {
                  const media = await quoted.download()
                  await sock.sendMessage(m.chat, {
                      sticker: media,
                      mentions
                  })
                  if (text) {
                      await sock.sendMessage(m.chat, {
                          text,
                          mentions
                      })
                  }
                  return
              }
              if (type === 'audioMessage') {
                  const media = await quoted.download()
                  const audioMsg = qMsg.audioMessage || {}
  
                  await sock.sendMessage(m.chat, {
                      audio: media,
                      mimetype: audioMsg.mimetype,
                      ptt: audioMsg.ptt || false,
                      mentions
                  })
  
                  if (text) {
                      await sock.sendMessage(m.chat, {
                          text,
                          mentions
                      })
                  }
                  return
              }
              if (type === 'documentMessage') {
                  const media = await quoted.download()
                  const docMsg = qMsg.documentMessage || {}
  
                  await sock.sendMessage(m.chat, {
                      document: media,
                      mimetype: docMsg.mimetype,
                      fileName: docMsg.fileName || 'file',
                      mentions
                  })
  
                  if (text) {
                      await sock.sendMessage(m.chat, {
                          text,
                          mentions
                      })
                  }
                  return
              }
              const quotedText =
                  quoted.text ||
                  qMsg.conversation ||
                  qMsg.extendedTextMessage?.text ||
                  ''
  
              const finalText = text || quotedText
  
              if (!finalText) {
                  return m.reply('❌ *Pesan kosong*')
              }
  
              return sock.sendMessage(m.chat, {
                  text: finalText,
                  mentions
              })
          }
          if (!text) {
              return m.reply(
                  `📢 *HIDETAG PREMIUM*\n\n` +
                  `• Reply pesan lalu ketik \`${m.prefix}ht\`\n` +
                  `• Atau ketik \`${m.prefix}ht <custom tag> | <pesan>\`\n\n` +
                  `• Contoh: \`${m.prefix}ht everyone | hai semua\`\n\n` +
                  `Support: teks, gambar, video, sticker, audio, dokumen`
              )
          }
  
          await sock.sendMessage(m.chat, {
              text: `@${m.chat} ${text} `,
              contextInfo: {
                  groupMentions: [{
                      groupJid: m.chat,
                      groupSubject: cmd
                  }],
                  mentionedJid: mentions
              }
          }, { quoted: m })
  
      } catch (err) {
          m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
