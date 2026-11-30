// main/creator2 — satu file: metadata + kode fitur (gabungan dari engine7/plugins/main/creator2.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "creator2",
  "command": [
    "creator2",
    "owner2"
  ],
  "category": "info",
  "desc": "Varian kontak owner dari LUXURY.",
  "usage": ".creator2",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/main").split('\\').join('/')
module.exports = __vx.plugin("main/creator2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/creator2.js'
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: LUXURY\nFitur SC Bot LUXURY 👑";
  
  
  const { generateWAMessageFromContent } = require("@whiskeysockets/baileys");
  
  let handler = async (m, { sock }) => {
    const msg = generateWAMessageFromContent(
      m.chat,
      {
        interactiveMessage: {
          header: {
            title: 'Owner Bot',
            subtitle: 'Informasi & Kontak'
          },
          body: {
            text: `Hai, jika ada pertanyaan, laporan bug, atau keperluan lainnya silakan hubungi owner melalui tombol di bawah ini.`
          },
          footer: {
            text: global.wm
          },
          nativeFlowMessage: {
            buttons: [
              {
                name: 'cta_call',
                buttonParamsJson: JSON.stringify({
                  display_text: 'Hubungi Owner',
                  phone_number: global.nomorown
                })
              },
              {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                  display_text: 'Chat WhatsApp',
                  url: `https://wa.me/${global.nomorown}`
                })
              },
              {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                  display_text: 'Saluran WhatsApp',
                  url: global.linkch
                })
              },
              {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                  display_text: 'Salin Nomor Owner',
                  copy_code: global.nomorown
                })
              },
              {
                name: 'single_select',
                buttonParamsJson: JSON.stringify({
                  title: 'Navigasi Cepat',
                  sections: [
                    {
                      title: 'Menu Bot',
                      rows: [
                        {
                          title: 'Menu Utama',
                          description: 'Buka menu bot',
                          id: '.menu'
                        },
                        {
                          title: 'Cek Status Bot',
                          description: 'Lihat kecepatan respon bot',
                          id: '.ping'
                        }
                      ]
                    }
                  ]
                })
              }
            ]
          }
        }
      },
      {
        quoted: m
      }
    )
  
    await sock.relayMessage(
      m.chat,
      msg.message,
      { messageId: msg.key.id }
    )
  }
  const pluginConfig = {
    name: 'creator2',
    alias: ['owner2'],
    category: 'main',
    description: 'Varian kontak owner dari LUXURY.',
    usage: '.creator2',
    example: '.creator2',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
